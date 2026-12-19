import asyncio
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.models.profile import Achievement, Project, StudentProfile
from app.models.user import AccountStatus, User, UserRole
from app.services.rag_service import reindex_student_documents

DEMO_PASSWORD = "StudentPass123!"
IT_DEPT = "Information Technology"

IT_STUDENTS = [
    {
        "email": "pankhuri.bhatia@univ.edu",
        "full_name": "Pankhuri Bhatia",
        "roll_number": "UE238068",
        "year_of_study": 3,
        "cgpa": 9.52,
        "headline": "Medical AI & Deep Learning Researcher",
        "bio": "Undergraduate IT researcher focused on medical image segmentation, cranial reconstruction pipelines, and reproducible deep learning.",
        "skills": ["Python", "PyTorch", "OpenCV", "FastAPI", "Docker", "Medical AI"],
        "github_url": "https://github.com/pankhuri-bhatia",
        "resume_summary": "Published MDPI Bioengineering paper on CRIGNet achieving 0.99 DSC across 2,160 CT scans.",
        "projects": [
            {
                "title": "CRIGNet Cranial Reconstruction Framework",
                "description": "End-to-end CT preprocessing, segmentation, and 3D implant generation cutting turnaround from 45 min to 30 sec.",
                "tech_stack": ["PyTorch", "OpenCV", "Python", "FastAPI"],
            }
        ],
        "achievements": [
            {
                "title": "Published in Bioengineering (MDPI)",
                "category": "publication",
                "issuer": "MDPI",
                "description": "Co-authored comprehensive AI framework for diagnosis and cranial implant generation.",
                "achieved_on": "2026-02",
            }
        ],
    },
    {
        "email": "shreyvardhan.singh@univ.edu",
        "full_name": "Shreyvardhan Singh",
        "roll_number": "UE238098",
        "year_of_study": 3,
        "cgpa": 8.94,
        "headline": "Robotics Systems & Autonomous Control Developer",
        "bio": "Combining embedded firmware, PID control, and computer vision to build competition-winning autonomous robots.",
        "skills": ["C++", "Python", "Arduino", "ROS2", "Embedded Systems", "OpenCV"],
        "github_url": "https://github.com/shreyvardhan-singh",
        "resume_summary": "National robotics podium finisher across IIIT Gwalior, DTU, IIT Mandi, and IIIT Delhi.",
        "projects": [
            {
                "title": "Autonomous Line Following & Maze Bot",
                "description": "High-speed sensor-fusion LFR robot with dynamic curve prediction and PID tuning.",
                "tech_stack": ["C++", "Arduino", "Python"],
            }
        ],
        "achievements": [
            {
                "title": "1st Position in RoboRace & 2nd in RoboSoccer",
                "category": "hackathon",
                "issuer": "CCET Chandigarh",
                "description": "Secured podium finishes across RoboWar, RoboRace, and LFR at IIIT Gwalior, DTU, and IIT Mandi.",
                "achieved_on": "2026-03",
            }
        ],
    },
    {
        "email": "daksh.goyal@univ.edu",
        "full_name": "Daksh Goyal",
        "roll_number": "UE208029",
        "year_of_study": 4,
        "cgpa": 9.41,
        "headline": "Algorithms, Systems & Competitive Programming Specialist",
        "bio": "Passionate about operating systems, compiler optimizations, distributed databases, and algorithmic problem solving.",
        "skills": ["C++", "Python", "PostgreSQL", "Linux", "Algorithms", "Go"],
        "github_url": "https://github.com/daksh-goyal",
        "resume_summary": "Secured AIR 49 in GATE CSIT with score 899/1000 among 123,967 candidates.",
        "projects": [
            {
                "title": "MiniLSM Key-Value Storage Engine",
                "description": "Crash-safe Log-Structured Merge tree engine in C++ supporting WAL recovery and Bloom filters.",
                "tech_stack": ["C++", "Linux", "CMake"],
            }
        ],
        "achievements": [
            {
                "title": "GATE CSIT All India Rank 49",
                "category": "award",
                "issuer": "IISc Bengaluru / MoE",
                "description": "Scored 899 (77.96 marks) out of 123,967 candidates nationwide.",
                "achieved_on": "2026-02",
            }
        ],
    },
    {
        "email": "aanya.kapoor@univ.edu",
        "full_name": "Aanya Kapoor",
        "roll_number": "UE228011",
        "year_of_study": 4,
        "cgpa": 9.18,
        "headline": "Full-Stack Web & Generative AI Engineer",
        "bio": "Building fast React + FastAPI SaaS products powered by RAG pipelines, semantic search, and clean UI design systems.",
        "skills": ["TypeScript", "React", "Tailwind CSS", "FastAPI", "PostgreSQL", "RAG"],
        "github_url": "https://github.com/aanya-kapoor",
        "resume_summary": "Software Engineering Intern at FinStack; shipped real-time document QA serving 12k active users.",
        "projects": [
            {
                "title": "Vizibble Campus Analytics",
                "description": "Student startup platform turning placement spreadsheets into shareable visual dashboards.",
                "tech_stack": ["React", "FastAPI", "PostgreSQL", "Tailwind CSS"],
            }
        ],
        "achievements": [
            {
                "title": "Software Freedom Day Lead Organizer",
                "category": "award",
                "issuer": "UIET Open Source Club",
                "description": "Organized hands-on Linux and Git workshops for 320+ freshmen.",
                "achieved_on": "2026-09",
            }
        ],
    },
    {
        "email": "aarav.sharma@univ.edu",
        "full_name": "Aarav Sharma",
        "roll_number": "UE228005",
        "year_of_study": 4,
        "cgpa": 8.88,
        "headline": "Cloud Native & DevOps Engineer",
        "bio": "Automating CI/CD pipelines, Kubernetes clusters, Terraform infrastructure, and OpenTelemetry observability stacks.",
        "skills": ["Docker", "Kubernetes", "Terraform", "AWS", "Python", "Go", "Linux"],
        "github_url": "https://github.com/aarav-sharma",
        "resume_summary": "DevOps Intern at CloudScale; cut staging deploy times from 18 minutes to 3.5 minutes.",
        "projects": [
            {
                "title": "AutoScale Campus Judge",
                "description": "Kubernetes-backed sandboxed code execution engine for university coding contests.",
                "tech_stack": ["Go", "Kubernetes", "Docker", "Redis"],
            }
        ],
        "achievements": [
            {
                "title": "Certified Kubernetes Application Developer",
                "category": "certification",
                "issuer": "CNCF",
                "description": "Earned CKAD certification with 92% score.",
                "achieved_on": "2026-05",
            }
        ],
    },
    {
        "email": "nisha.malhotra@univ.edu",
        "full_name": "Nisha Malhotra",
        "roll_number": "UE238054",
        "year_of_study": 3,
        "cgpa": 9.29,
        "headline": "Natural Language Processing & LLM Engineer",
        "bio": "Fine-tuning lightweight language models for multilingual Indian education and low-resource QA tasks.",
        "skills": ["Python", "PyTorch", "Transformers", "RAG", "SQL", "FastAPI"],
        "github_url": "https://github.com/nisha-malhotra",
        "resume_summary": "Research intern working on Hindi-English code-mixed retrieval benchmarks.",
        "projects": [
            {
                "title": "BhashaTutor AI Assistant",
                "description": "Multilingual tutoring bot using RAG over university lecture notes with citation highlighting.",
                "tech_stack": ["Python", "PyTorch", "FastAPI", "PostgreSQL"],
            }
        ],
        "achievements": [
            {
                "title": "Smart India Hackathon Finalist",
                "category": "hackathon",
                "issuer": "MoE Innovation Cell",
                "description": "Top 5 finalist in the Smart Education software edition.",
                "achieved_on": "2026-08",
            }
        ],
    },
    {
        "email": "rohit.verma@univ.edu",
        "full_name": "Rohit Verma",
        "roll_number": "UE238077",
        "year_of_study": 3,
        "cgpa": 8.61,
        "headline": "Cybersecurity & Network Defense Analyst",
        "bio": "Ethical hacker exploring web app security, cloud IAM hardening, threat detection, and CTF competitions.",
        "skills": ["Python", "Linux", "Wireshark", "Burp Suite", "Docker", "OAuth2"],
        "github_url": "https://github.com/rohit-verma",
        "resume_summary": "Captain of the IT Department CTF team; ranked top 10 nationally.",
        "projects": [
            {
                "title": "NetSentinel Intrusion Dashboard",
                "description": "Real-time anomaly detector flagging port scans and credential stuffing across campus Wi-Fi labs.",
                "tech_stack": ["Python", "FastAPI", "React", "Docker"],
            }
        ],
        "achievements": [
            {
                "title": "National Cyber Suraksha CTF — Rank 4",
                "category": "award",
                "issuer": "CERT-In",
                "description": "Led forensics and web security challenges for a 4-member team.",
                "achieved_on": "2026-04",
            }
        ],
    },
    {
        "email": "simran.kaur@univ.edu",
        "full_name": "Simran Kaur",
        "roll_number": "UE248039",
        "year_of_study": 2,
        "cgpa": 9.35,
        "headline": "Frontend Architecture & Data Visualization Engineer",
        "bio": "Designing responsive React dashboards, interactive SVG charts, and accessible student-first web tools.",
        "skills": ["React", "TypeScript", "Tailwind CSS", "Recharts", "Figma", "Next.js"],
        "github_url": "https://github.com/simran-kaur",
        "resume_summary": "Design Lead for the IT Editorial Committee; designed digital yearbook and club portals.",
        "projects": [
            {
                "title": "IT Placement Pulse Visualizer",
                "description": "Interactive placement dashboard featuring company-wise package distributions and role breakdowns.",
                "tech_stack": ["React", "TypeScript", "Recharts", "Tailwind CSS"],
            }
        ],
        "achievements": [
            {
                "title": "Best UI/UX Award — GOONJ Techfest",
                "category": "hackathon",
                "issuer": "UIET Technical Council",
                "description": "First place for designing a WCAG-compliant campus accessibility portal.",
                "achieved_on": "2026-03",
            }
        ],
    },
    {
        "email": "kunal.bansal@univ.edu",
        "full_name": "Kunal Bansal",
        "roll_number": "UE248024",
        "year_of_study": 2,
        "cgpa": 8.74,
        "headline": "Mobile App & Cross-Platform Developer",
        "bio": "Building crisp Flutter and React Native apps for campus events, attendance tracking, and peer study groups.",
        "skills": ["Flutter", "Dart", "React Native", "Firebase", "TypeScript", "SQL"],
        "github_url": "https://github.com/kunal-bansal",
        "resume_summary": "Maintainer of the CampusConnect mobile app with 1,800+ student downloads.",
        "projects": [
            {
                "title": "CampusConnect Companion App",
                "description": "All-in-one timetable, noticeboard, and hackathon registration app for IT students.",
                "tech_stack": ["Flutter", "Dart", "PostgreSQL"],
            }
        ],
        "achievements": [
            {
                "title": "GDG Flutter Build Sprint Winner",
                "category": "hackathon",
                "issuer": "Google Developer Groups",
                "description": "Winner of the Best Student Utility App category.",
                "achieved_on": "2026-09",
            }
        ],
    },
    {
        "email": "tanya.chawla@univ.edu",
        "full_name": "Tanya Chawla",
        "roll_number": "UE228091",
        "year_of_study": 4,
        "cgpa": 9.07,
        "headline": "Data Engineering & Analytics Pipeline Builder",
        "bio": "Passionate about ETL orchestration, warehouse modeling, streaming Kafka ingestion, and BI storytelling.",
        "skills": ["Python", "SQL", "Airflow", "PostgreSQL", "Spark", "Docker"],
        "github_url": "https://github.com/tanya-chawla",
        "resume_summary": "Data Engineering Intern at MetricFlow; built automated nightly ETL serving 40+ analysts.",
        "projects": [
            {
                "title": "StreamPulse Event Pipeline",
                "description": "Real-time Kafka-to-PostgreSQL analytics engine tracking campus library and lab utilization.",
                "tech_stack": ["Python", "Airflow", "PostgreSQL", "Docker"],
            }
        ],
        "achievements": [
            {
                "title": "Dean's List for Academic Excellence",
                "category": "award",
                "issuer": "Department of IT",
                "description": "Recognized for maintaining 9.0+ CGPA across six consecutive semesters.",
                "achieved_on": "2026-06",
            }
        ],
    },
    {
        "email": "manav.gill@univ.edu",
        "full_name": "Manav Gill",
        "roll_number": "UE238045",
        "year_of_study": 3,
        "cgpa": 8.53,
        "headline": "Distributed Backend & API Performance Engineer",
        "bio": "Focused on high-throughput async Python/FastAPI services, PostgreSQL indexing, and caching strategies.",
        "skills": ["Python", "FastAPI", "PostgreSQL", "Redis", "Docker", "Pytest"],
        "github_url": "https://github.com/manav-gill",
        "resume_summary": "Open-source contributor to async SQLAlchemy utilities and testing fixtures.",
        "projects": [
            {
                "title": "QuickExam Async Test Engine",
                "description": "High-concurrency quiz platform handling 2,500 simultaneous student submissions with sub-80ms p95.",
                "tech_stack": ["Python", "FastAPI", "PostgreSQL", "Redis"],
            }
        ],
        "achievements": [
            {
                "title": "Open Source Mentor — Campus Hacktoberfest",
                "category": "award",
                "issuer": "IT Coding Society",
                "description": "Reviewed 120+ student pull requests during the annual open-source month.",
                "achieved_on": "2026-10",
            }
        ],
    },
    {
        "email": "ria.deshmukh@univ.edu",
        "full_name": "Ria Deshmukh",
        "roll_number": "UE248063",
        "year_of_study": 2,
        "cgpa": 9.15,
        "headline": "IoT Software & Smart Campus Developer",
        "bio": "Connecting ESP32 sensor nodes with cloud dashboards to automate energy saving and lab safety alerts.",
        "skills": ["Python", "C++", "ESP32", "MQTT", "FastAPI", "React"],
        "github_url": "https://github.com/ria-deshmukh",
        "resume_summary": "Built campus energy monitoring prototype deployed across Block 1 computer labs.",
        "projects": [
            {
                "title": "EcoLab Smart Energy Monitor",
                "description": "MQTT telemetry and FastAPI alerting system reducing idle lab AC consumption by 19%.",
                "tech_stack": ["Python", "ESP32", "FastAPI", "React"],
            }
        ],
        "achievements": [
            {
                "title": "1st Runner-Up — GreenTech Ideathon",
                "category": "hackathon",
                "issuer": "University Innovation Council",
                "description": "Awarded seed grant for campus-wide IoT energy deployment.",
                "achieved_on": "2026-07",
            }
        ],
    },
]


async def seed_it_students(db: AsyncSession) -> tuple[int, int]:
    created_count = 0
    skipped_count = 0
    now = datetime.now(timezone.utc)
    hashed_pw = hash_password(DEMO_PASSWORD)

    for data in IT_STUDENTS:
        existing = (
            await db.execute(select(User).where(User.email == data["email"]))
        ).scalar_one_or_none()
        if existing is not None:
            skipped_count += 1
            continue

        user = User(
            email=data["email"],
            full_name=data["full_name"],
            password_hash=hashed_pw,
            role=UserRole.STUDENT,
            status=AccountStatus.ACTIVE,
            verified_at=now,
        )
        db.add(user)
        await db.flush()

        profile = StudentProfile(
            user_id=user.id,
            roll_number=data["roll_number"],
            department=IT_DEPT,
            year_of_study=data["year_of_study"],
            cgpa=data["cgpa"],
            headline=data["headline"],
            bio=data["bio"],
            skills=data["skills"],
            github_url=data.get("github_url"),
            resume_summary=data.get("resume_summary", ""),
        )
        db.add(profile)
        await db.flush()

        for proj in data["projects"]:
            db.add(
                Project(
                    student_profile_id=profile.id,
                    title=proj["title"],
                    description=proj["description"],
                    tech_stack=proj["tech_stack"],
                )
            )
        for ach in data["achievements"]:
            db.add(
                Achievement(
                    student_profile_id=profile.id,
                    title=ach["title"],
                    category=ach["category"],
                    issuer=ach["issuer"],
                    description=ach["description"],
                    achieved_on=ach["achieved_on"],
                )
            )
        await db.flush()
        await reindex_student_documents(db, profile.id)
        created_count += 1

    await db.commit()
    return created_count, skipped_count


async def main() -> None:
    async with AsyncSessionLocal() as session:
        created, skipped = await seed_it_students(session)
        print(
            f"[OK] {IT_DEPT} students created={created}, skipped={skipped} "
            f"(password: {DEMO_PASSWORD})"
        )


if __name__ == "__main__":
    asyncio.run(main())
