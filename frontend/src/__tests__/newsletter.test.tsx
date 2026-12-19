import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { AdminNewsletterPage } from "../pages/AdminNewsletterPage";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("AdminNewsletterPage", () => {
  it("loads options, uses AI bot to suggest students, and generates editorial newsletter", async () => {
    const mockStudent = {
      student_id: "s1",
      full_name: "Maya Lin",
      email: "maya@univ.edu",
      roll_number: "CS-501",
      department: "Computer Science",
      year_of_study: 4,
      cgpa: 9.6,
      headline: "AI Researcher",
      skills: ["Python", "PyTorch", "RAG"],
      project_count: 1,
      achievement_count: 1,
    };

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes("/admin/newsletters/options")) {
        return new Response(
          JSON.stringify({
            departments: ["Computer Science"],
            total_active_students: 1,
            students: [mockStudent],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/admin/newsletters/suggest")) {
        return new Response(
          JSON.stringify({
            query: "AI RAG",
            answer: "Found 1 top matching student(s): Maya Lin",
            results: [
              {
                ...mockStudent,
                profile_id: "p1",
                match_score: 0.92,
                matched_snippets: [
                  { source_type: "project", content: "NeuroSearch RAG", score: 0.92 },
                ],
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/admin/newsletters") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            id: "n1",
            title: "Annual Chronicle 2025–2026",
            subtitle: "Celebrating excellence",
            academic_year: "2025-2026",
            scope: "college",
            department: null,
            theme: "editorial",
            editor_note: "An inspiring year.",
            selected_student_ids: ["s1"],
            created_at: "2026-12-19T10:00:00Z",
            snapshot: {
              stats: {
                student_count: 1,
                department_count: 1,
                project_count: 1,
                achievement_count: 1,
                avg_cgpa: 9.6,
                top_skills: ["PyTorch", "RAG"],
              },
              spotlight: {
                ...mockStudent,
                bio: "Published RAG research.",
                resume_summary: "",
                projects: [
                  {
                    id: "pr1",
                    title: "NeuroSearch RAG",
                    description: "Fast retrieval engine.",
                    tech_stack: ["PyTorch"],
                  },
                ],
                achievements: [
                  {
                    id: "ac1",
                    title: "National AI Hackathon Winner",
                    category: "hackathon",
                    issuer: "IEEE",
                    description: "First place.",
                  },
                ],
              },
              departments: [
                {
                  name: "Computer Science",
                  student_count: 1,
                  project_count: 1,
                  achievement_count: 1,
                  students: [
                    {
                      ...mockStudent,
                      bio: "Published RAG research.",
                      resume_summary: "",
                      projects: [],
                      achievements: [],
                    },
                  ],
                },
              ],
            },
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/admin/newsletters")) {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <AdminNewsletterPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/ai student selector bot/i)).toBeInTheDocument();
    });

    // Generate newsletter preview
    await user.click(screen.getByRole("button", { name: /generate newsletter/i }));
    await waitFor(() => {
      expect(screen.getByText(/contents\./i)).toBeInTheDocument();
      expect(screen.getAllByText(/student spotlight/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/national ai hackathon winner/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByRole("button", { name: /print \/ save pdf/i })).toBeInTheDocument();
    });
  });
});
