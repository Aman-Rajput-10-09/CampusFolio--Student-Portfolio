import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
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
    await user.click(screen.getByRole("button", { name: /ask rag bot/i }));

    await waitFor(() => {
      expect(screen.getByText("Ananya Verma")).toBeInTheDocument();
      expect(screen.getByText(/89% match/i)).toBeInTheDocument();
      expect(screen.getByText(/medical rag copilot/i)).toBeInTheDocument();
    });
  });
});
