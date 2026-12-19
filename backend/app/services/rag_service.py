import hashlib
import math
import re
from collections import defaultdict

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.profile import Achievement, Project, StudentDocument, StudentProfile
from app.models.user import AccountStatus, User

EMBEDDING_DIM = 256

_STOP_WORDS = {
    "a",
    "an",
    "the",
    "and",
    "or",
    "for",
    "of",
    "in",
    "on",
    "to",
    "with",
    "by",
    "from",
    "is",
    "are",
    "was",
    "were",
    "be",
    "been",
    "who",
    "what",
    "which",
    "that",
    "this",
    "these",
    "those",
    "me",
    "my",
    "show",
    "find",
    "get",
    "list",
    "students",
    "student",
    "have",
    "has",
    "having",
    "any",
    "about",
    "give",
    "top",
    "best",
    "looking",
    "need",
    "can",
    "do",
    "does",
}


def _tokenize(text: str) -> list[str]:
    lowered = text.lower()
    raw_tokens = re.findall(r"[a-z0-9][a-z0-9+#._-]*", lowered)
    tokens: list[str] = []
    for tok in raw_tokens:
        clean = tok.strip("._-")
        if not clean or clean in _STOP_WORDS:
            continue
        tokens.append(clean)
    return tokens


def compute_embedding(text: str, dim: int = EMBEDDING_DIM) -> list[float]:
    """Compute a deterministic L2-normalized hashed feature embedding."""
    vec = [0.0] * dim
    tokens = _tokenize(text)
    if not tokens:
        return vec

    features: list[tuple[str, float]] = []
    for tok in tokens:
        features.append((f"w:{tok}", 2.0))
        # Prefix / character n-gram features for partial matching (e.g. ml/pytorch/postgres)
        if len(tok) >= 4:
            for i in range(len(tok) - 2):
                features.append((f"c:{tok[i:i+3]}", 0.35))
    # Bigrams capture phrases like "machine learning", "vector search"
    for i in range(len(tokens) - 1):
        features.append((f"b:{tokens[i]}_{tokens[i+1]}", 1.5))

    for feat, weight in features:
        digest = hashlib.blake2b(feat.encode("utf-8"), digest_size=8).digest()
        h = int.from_bytes(digest, "little")
        idx = h % dim
        sign = 1.0 if ((h >> 63) & 1) == 0 else -1.0
        vec[idx] += sign * weight

    norm = math.sqrt(sum(v * v for v in vec))
    if norm > 0.0:
        vec = [round(v / norm, 6) for v in vec]
    return vec


def cosine_similarity(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0.0 or nb == 0.0:
        return 0.0
    return max(0.0, dot / (na * nb))


def _build_profile_text(profile: StudentProfile, user: User) -> str:
    skills_text = ", ".join(profile.skills or [])
    cgpa_text = f"{profile.cgpa:.2f}" if profile.cgpa is not None else "N/A"
    return (
        f"Student: {user.full_name} ({profile.roll_number}). "
        f"Department: {profile.department}. Batch: {profile.batch or profile.year_of_study}. CGPA: {cgpa_text}. "
        f"Headline: {profile.headline}. "
        f"Skills: {skills_text}. "
        f"Bio: {profile.bio}. "
        f"Summary: {profile.resume_summary}."
    ).strip()


def _build_project_text(project: Project, user: User) -> str:
    stack = ", ".join(project.tech_stack or [])
    return (
        f"Project by {user.full_name}: {project.title}. "
        f"Tech stack: {stack}. "
        f"Description: {project.description}."
    ).strip()


def _build_achievement_text(achievement: Achievement, user: User) -> str:
    when = f" ({achievement.achieved_on})" if achievement.achieved_on else ""
    return (
        f"Achievement by {user.full_name}: {achievement.title}{when}. "
        f"Category: {achievement.category}. Issuer: {achievement.issuer}. "
        f"Details: {achievement.description}."
    ).strip()


async def reindex_student_documents(db: AsyncSession, student_profile_id: str) -> int:
    """Rebuild all RAG document chunks & embeddings for a single student."""
    result = await db.execute(
        select(StudentProfile)
        .options(
            selectinload(StudentProfile.user),
            selectinload(StudentProfile.projects),
            selectinload(StudentProfile.achievements),
        )
        .execution_options(populate_existing=True)
        .where(StudentProfile.id == student_profile_id)
    )
    profile = result.scalar_one_or_none()
    if profile is None:
        return 0

    await db.execute(
        delete(StudentDocument).where(StudentDocument.student_profile_id == student_profile_id)
    )

    chunks: list[tuple[str, str, str]] = [
        ("profile", profile.id, _build_profile_text(profile, profile.user))
    ]
    for project in profile.projects:
        chunks.append(("project", project.id, _build_project_text(project, profile.user)))
    for ach in profile.achievements:
        chunks.append(("achievement", ach.id, _build_achievement_text(ach, profile.user)))

    for source_type, source_id, content in chunks:
        db.add(
            StudentDocument(
                student_profile_id=profile.id,
                source_type=source_type,
                source_id=source_id,
                content=content,
                embedding=compute_embedding(content),
            )
        )

    await db.flush()
    return len(chunks)


def _keyword_overlap_score(query: str, text: str) -> float:
    q_tokens = set(_tokenize(query))
    if not q_tokens:
        return 0.0
    t_lower = text.lower()
    hits = sum(1 for tok in q_tokens if tok in t_lower)
    return hits / len(q_tokens)


async def retrieve_top_students_rag(
    db: AsyncSession,
    query: str,
    top_k: int = 5,
    department: str | None = None,
    year_of_study: int | None = None,
    min_cgpa: float | None = None,
) -> dict:
    """Hybrid filter + vector cosine similarity + lexical boost RAG retrieval."""
    stmt = (
        select(StudentProfile)
        .join(User, User.id == StudentProfile.user_id)
        .options(
            selectinload(StudentProfile.user),
            selectinload(StudentProfile.projects),
            selectinload(StudentProfile.achievements),
            selectinload(StudentProfile.documents),
        )
        .where(User.status == AccountStatus.ACTIVE)
    )
    if department and department.strip():
        stmt = stmt.where(StudentProfile.department.ilike(f"%{department.strip()}%"))
    if year_of_study is not None:
        stmt = stmt.where(StudentProfile.year_of_study == year_of_study)
    if min_cgpa is not None:
        stmt = stmt.where(StudentProfile.cgpa >= min_cgpa)

    result = await db.execute(stmt)
    profiles = list(result.scalars().all())
    if not profiles:
        return {
            "query": query,
            "answer": "No active students matched your query and filter criteria.",
            "results": [],
        }

    q_vec = compute_embedding(query)
    scored: list[tuple[float, StudentProfile, list[dict]]] = []

    for profile in profiles:
        docs = list(profile.documents)
        if not docs:
            # Build on-the-fly fallback chunk if student hasn't edited yet
            text = _build_profile_text(profile, profile.user)
            docs_scored = [
                (
                    0.6 * cosine_similarity(q_vec, compute_embedding(text))
                    + 0.4 * _keyword_overlap_score(query, text),
                    "profile",
                    text,
                )
            ]
        else:
            docs_scored = []
            for doc in docs:
                sim = cosine_similarity(q_vec, doc.embedding)
                kw = _keyword_overlap_score(query, doc.content)
                combined = 0.55 * sim + 0.45 * kw
                docs_scored.append((combined, doc.source_type, doc.content))

        docs_scored.sort(key=lambda item: item[0], reverse=True)
        best_score = docs_scored[0][0]
        # Slight boost when multiple chunks match
        extra_boost = 0.0
        if len(docs_scored) > 1:
            extra_boost = 0.1 * sum(s for s, _, _ in docs_scored[1:3]) / min(2, len(docs_scored) - 1)
        total_score = min(1.0, best_score + extra_boost)

        if total_score < 0.05:
            continue

        snippets = [
            {"source_type": st, "content": content, "score": round(score, 4)}
            for score, st, content in docs_scored[:2]
            if score >= 0.05
        ]
        scored.append((total_score, profile, snippets))

    scored.sort(key=lambda item: item[0], reverse=True)
    top_matches = scored[:top_k]

    if not top_matches:
        return {
            "query": query,
            "answer": (
                f"I searched {len(profiles)} active student portfolio(s) for "
                f"'{query}', but found no strong matches. Try broader skills, "
                f"project topics, or relaxed filters."
            ),
            "results": [],
        }

    formatted_results = []
    summary_lines = []
    for score, profile, snippets in top_matches:
        skills = list(profile.skills or [])
        cgpa_str = f"{profile.cgpa:.2f}" if profile.cgpa is not None else "N/A"
        formatted_results.append(
            {
                "student_id": profile.user_id,
                "profile_id": profile.id,
                "full_name": profile.user.full_name,
                "email": profile.user.email,
                "roll_number": profile.roll_number,
                "department": profile.department,
                "year_of_study": profile.year_of_study,
                "batch": profile.batch,
                "cgpa": profile.cgpa,
                "headline": profile.headline,
                "skills": skills,
                "project_count": len(profile.projects),
                "achievement_count": len(profile.achievements),
                "match_score": round(score, 4),
                "matched_snippets": snippets,
            }
        )
        top_reason = snippets[0]["content"] if snippets else f"Skills: {', '.join(skills[:5])}"
        short_reason = top_reason[:140] + ("..." if len(top_reason) > 140 else "")
        summary_lines.append(
            f"• {profile.user.full_name} ({profile.department}, Year {profile.year_of_study}, "
            f"CGPA {cgpa_str}, match {int(round(score * 100))}%): {short_reason}"
        )

    answer = (
        f"Found {len(formatted_results)} top matching student(s) for '{query}':\n"
        + "\n".join(summary_lines)
    )

    return {
        "query": query,
        "answer": answer,
        "results": formatted_results,
    }
