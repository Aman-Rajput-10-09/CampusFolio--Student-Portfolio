import { Award, Camera, Check, FolderGit2, ImagePlus, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Layout } from "../components/Layout";
import { apiRequest, getStoredToken } from "../lib/api";
import type { StudentPortfolio } from "../types";

export function StudentDashboard() {
  const [portfolio, setPortfolio] = useState<StudentPortfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Editable profile fields
  const [department, setDepartment] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState(1);
  const [cgpa, setCgpa] = useState("");
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [resumeSummary, setResumeSummary] = useState("");

  // New project form
  const [projTitle, setProjTitle] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projStack, setProjStack] = useState("");
  const [projRepo, setProjRepo] = useState("");

  // New achievement form
  const [achTitle, setAchTitle] = useState("");
  const [achCategory, setAchCategory] = useState("hackathon");
  const [achIssuer, setAchIssuer] = useState("");
  const [achDesc, setAchDesc] = useState("");
  const [achDate, setAchDate] = useState("");

  const loadPortfolio = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<StudentPortfolio>("/students/me/portfolio");
      setPortfolio(data);
      setDepartment(data.department);
      setYearOfStudy(data.year_of_study);
      setCgpa(data.cgpa != null ? String(data.cgpa) : "");
      setHeadline(data.headline);
      setBio(data.bio);
      setSkillsText(data.skills.join(", "));
      setGithubUrl(data.github_url || "");
      setLinkedinUrl(data.linkedin_url || "");
      setResumeSummary(data.resume_summary);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      const updated = await apiRequest<StudentPortfolio>("/students/me/portfolio", {
        method: "PUT",
        body: JSON.stringify({
          department,
          year_of_study: Number(yearOfStudy),
          cgpa: cgpa.trim() ? Number(cgpa) : null,
          headline,
          bio,
          skills: skillsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          github_url: githubUrl || null,
          linkedin_url: linkedinUrl || null,
          resume_summary: resumeSummary,
        }),
      });
      setPortfolio(updated);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/students/me/projects", {
      method: "POST",
      body: JSON.stringify({
        title: projTitle,
        description: projDesc,
        tech_stack: projStack
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        repo_url: projRepo || null,
      }),
    });
    setProjTitle("");
    setProjDesc("");
    setProjStack("");
    setProjRepo("");
    await loadPortfolio();
  };

  const handleDeleteProject = async (id: string) => {
    await apiRequest(`/students/me/projects/${id}`, { method: "DELETE" });
    await loadPortfolio();
  };

  const handleAddAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/students/me/achievements", {
      method: "POST",
      body: JSON.stringify({
        title: achTitle,
        category: achCategory,
        issuer: achIssuer,
        description: achDesc,
        achieved_on: achDate || null,
      }),
    });
    setAchTitle("");
    setAchIssuer("");
    setAchDesc("");
    setAchDate("");
    await loadPortfolio();
  };

  const handleDeleteAchievement = async (id: string) => {
    await apiRequest(`/students/me/achievements/${id}`, { method: "DELETE" });
    await loadPortfolio();
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    const token = getStoredToken();
    const res = await fetch("/api/v1/students/me/avatar", {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    if (res.ok) {
      await loadPortfolio();
    }
    e.target.value = "";
  };

  const handleAchievementImageUpload = async (
    achievementId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    const token = getStoredToken();
    const res = await fetch(`/api/v1/students/me/achievements/${achievementId}/image`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    if (res.ok) {
      await loadPortfolio();
    }
    e.target.value = "";
  };

  return (
    <Layout>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Portfolio</h1>
          <p className="mt-1 text-sm text-slate-600">
            Keep your profile, projects, and achievements up to date. Every save automatically
            indexes your portfolio for faculty discovery and RAG search.
          </p>
        </div>
        {portfolio && (
          <div className="flex items-center gap-3">
            {portfolio.avatar_url ? (
              <img
                src={portfolio.avatar_url}
                alt={portfolio.full_name}
                className="h-12 w-12 rounded-full border-2 border-brand-500 object-cover shadow-sm"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                {portfolio.full_name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <label className="btn-secondary cursor-pointer !py-1.5 text-xs">
              <Camera className="h-3.5 w-3.5" />
              Photo
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              Roll No: {portfolio.roll_number}
            </span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading portfolio...</div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Profile Editor */}
          <form onSubmit={handleSaveProfile} className="card space-y-4 p-6 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Profile Details</h2>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <Check className="h-3.5 w-3.5" /> Saved & indexed
                </span>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Department</label>
                <input
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Year</label>
                <select
                  value={yearOfStudy}
                  onChange={(e) => setYearOfStudy(Number(e.target.value))}
                  className="input-field"
                >
                  {[1, 2, 3, 4, 5, 6].map((y) => (
                    <option key={y} value={y}>
                      Year {y}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  CGPA (0 - 10)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={cgpa}
                  onChange={(e) => setCgpa(e.target.value)}
                  placeholder="9.10"
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Headline</label>
              <input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Full-Stack & Machine Learning Engineer"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Skills (comma-separated)
              </label>
              <input
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="Python, FastAPI, React, PostgreSQL, PyTorch"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell faculty about your interests and strengths..."
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Resume / Research Summary
              </label>
              <textarea
                rows={2}
                value={resumeSummary}
                onChange={(e) => setResumeSummary(e.target.value)}
                placeholder="Internships, publications, core coursework..."
                className="input-field"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">GitHub URL</label>
                <input
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  LinkedIn URL
                </label>
                <input
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? "Saving..." : "Save Portfolio"}
              </button>
            </div>
          </form>

          {/* Add forms column */}
          <div className="space-y-6">
            <form onSubmit={handleAddProject} className="card space-y-3 p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <FolderGit2 className="h-4 w-4 text-brand-600" />
                Add Project
              </h3>
              <input
                required
                value={projTitle}
                onChange={(e) => setProjTitle(e.target.value)}
                placeholder="Project title"
                className="input-field"
              />
              <textarea
                rows={2}
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                placeholder="What did you build and achieve?"
                className="input-field"
              />
              <input
                value={projStack}
                onChange={(e) => setProjStack(e.target.value)}
                placeholder="Tech stack (comma-separated)"
                className="input-field"
              />
              <input
                value={projRepo}
                onChange={(e) => setProjRepo(e.target.value)}
                placeholder="Repo URL (optional)"
                className="input-field"
              />
              <button type="submit" className="btn-primary w-full">
                <Plus className="h-4 w-4" />
                Add Project
              </button>
            </form>

            <form onSubmit={handleAddAchievement} className="card space-y-3 p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Award className="h-4 w-4 text-amber-600" />
                Add Achievement
              </h3>
              <input
                required
                value={achTitle}
                onChange={(e) => setAchTitle(e.target.value)}
                placeholder="Achievement title"
                className="input-field"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={achCategory}
                  onChange={(e) => setAchCategory(e.target.value)}
                  className="input-field"
                >
                  <option value="hackathon">Hackathon</option>
                  <option value="certification">Certification</option>
                  <option value="publication">Publication</option>
                  <option value="award">Award</option>
                </select>
                <input
                  value={achDate}
                  onChange={(e) => setAchDate(e.target.value)}
                  placeholder="2026-08"
                  className="input-field"
                />
              </div>
              <input
                value={achIssuer}
                onChange={(e) => setAchIssuer(e.target.value)}
                placeholder="Issuer / Organization"
                className="input-field"
              />
              <textarea
                rows={2}
                value={achDesc}
                onChange={(e) => setAchDesc(e.target.value)}
                placeholder="Brief details"
                className="input-field"
              />
              <button type="submit" className="btn-secondary w-full">
                <Plus className="h-4 w-4" />
                Add Achievement
              </button>
            </form>
          </div>

          {/* Projects & Achievements list */}
          <div className="card p-6 lg:col-span-3">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">
              Projects ({portfolio?.projects.length ?? 0})
            </h2>
            {portfolio && portfolio.projects.length === 0 ? (
              <p className="text-sm text-slate-500">No projects added yet.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {portfolio?.projects.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/50 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-slate-900">{p.title}</div>
                      <button
                        onClick={() => handleDeleteProject(p.id)}
                        aria-label={`Delete ${p.title}`}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{p.description}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {p.tech_stack.map((t) => (
                        <span
                          key={t}
                          className="rounded bg-white px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <h2 className="mb-4 mt-8 text-lg font-semibold text-slate-900">
              Achievements ({portfolio?.achievements.length ?? 0})
            </h2>
            {portfolio && portfolio.achievements.length === 0 ? (
              <p className="text-sm text-slate-500">No achievements added yet.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {portfolio?.achievements.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-lg border border-slate-200 bg-amber-50/30 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-slate-900">{a.title}</div>
                        <div className="text-xs text-slate-500">
                          {a.category} {a.issuer ? `• ${a.issuer}` : ""}{" "}
                          {a.achieved_on ? `• ${a.achieved_on}` : ""}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteAchievement(a.id)}
                        aria-label={`Delete ${a.title}`}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">{a.description}</p>
                    {a.image_url && (
                      <img
                        src={a.image_url}
                        alt={a.title}
                        className="mt-3 h-36 w-full rounded-lg border border-amber-200 object-cover"
                      />
                    )}
                    <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <ImagePlus className="h-3.5 w-3.5" />
                      {a.image_url ? "Replace Certificate Image" : "Upload Certificate Image"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => handleAchievementImageUpload(a.id, e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
