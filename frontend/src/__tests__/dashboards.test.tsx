import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { StudentDashboard } from "../pages/StudentDashboard";
import { AdminDashboard } from "../pages/AdminDashboard";
import { FacultyRagBot } from "../pages/FacultyRagBot";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("Admin & Faculty RAG UI", () => {
  it("lists pending users and lets admin approve an account", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes("/admin/stats")) {
        return new Response(
          JSON.stringify({
            total_users: 2,
            pending_approval: 1,
            active: 1,
            rejected: 0,
            suspended: 0,
            students: 1,
            faculty: 0,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/admin/users/s1/status") && init?.method === "PATCH") {
        return new Response(
          JSON.stringify({
            id: "s1",
            email: "sara@univ.edu",
            full_name: "Sara Lee",
            role: "student",
            status: "active",
            created_at: "2026-12-19T10:00:00Z",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/admin/users")) {
        return new Response(
          JSON.stringify([
            {
              id: "s1",
              email: "sara@univ.edu",
              full_name: "Sara Lee",
              role: "student",
              status: "pending_approval",
              department: "Computer Science",
              identifier: "CS-201",
              created_at: "2026-12-19T10:00:00Z",
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <AdminDashboard />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Sara Lee")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /approve/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/admin/users/s1/status"),
        expect.objectContaining({ method: "PATCH" })
      );
    });
  });

  it("queries RAG bot and renders ranked student match snippets", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          query: "FastAPI and PyTorch",
          answer: "Found 1 top matching student(s) for 'FastAPI and PyTorch':",
          results: [
            {
              student_id: "u1",
              profile_id: "p1",
              full_name: "Ananya Verma",
              email: "ananya@univ.edu",
              roll_number: "CS-401",
              department: "Computer Science",
              year_of_study: 4,
              cgpa: 9.3,
              headline: "AI & NLP Research Engineer",
              skills: ["Python", "FastAPI", "PyTorch"],
              project_count: 1,
              achievement_count: 0,
              match_score: 0.89,
              matched_snippets: [
                {
                  source_type: "project",
                  content: "Project by Ananya Verma: Medical RAG Copilot.",
                  score: 0.89,
                },
              ],
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <FacultyRagBot />
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(
      screen.getByPlaceholderText(/find top students/i),
      "FastAPI and PyTorch"
    );
    await user.click(screen.getByRole("button", { name: /search portfolios/i }));

    await waitFor(() => {
      expect(screen.getByText("Ananya Verma")).toBeInTheDocument();
      expect(screen.getByText(/89% match/i)).toBeInTheDocument();
      expect(screen.getByText(/medical rag copilot/i)).toBeInTheDocument();
    });
  });
});

it("starts read-only, discards cancelled edits and separates saving from sharing", async () => {
  const user = userEvent.setup();
  const profile = { full_name: "Student", department: "IT", year_of_study: 1, headline: "Original",
    bio: "", skills: [], github_url: "", linkedin_url: "", resume_summary: "", projects: [], achievements: [] };
  const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(JSON.stringify(profile),
    { headers: { "Content-Type": "application/json" } }));
  render(<MemoryRouter><AuthProvider><StudentDashboard /></AuthProvider></MemoryRouter>);
  const edit = await screen.findByRole("button", { name: "Edit profile" });
  expect(screen.queryByRole("textbox")).toBeNull();
  await user.click(edit);
  await user.type(screen.getByLabelText("Headline"), " draft");
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.getByText("Original")).toBeInTheDocument();
  expect(fetch.mock.calls.some(([, init]) => init?.method === "PUT")).toBe(false);
  await user.click(edit);
  expect(screen.getByLabelText("Headline")).toHaveValue("Original");
  await user.click(screen.getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("Profile saved.")).toBeInTheDocument();
  expect(screen.queryByRole("textbox")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Add project" }));
  await user.type(screen.getByLabelText(/Project name/), "Weather station");
  await user.click(screen.getByRole("button", { name: "Save project" }));
  expect(await screen.findByText(/Project added to your portfolio/)).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Add project" }));
  await user.type(screen.getByLabelText(/Project name/), "Robot");
  await user.click(screen.getAllByRole("button", { name: /Save & share/ })[0]);
  expect(await screen.findByText(/Project saved and shared/)).toBeInTheDocument();
  const saves = fetch.mock.calls.filter(([, init]) => init?.method === "POST");
  expect(saves.map(([, init]) => JSON.parse(String(init?.body)).share_on_feed)).toEqual([false, true]);
});
