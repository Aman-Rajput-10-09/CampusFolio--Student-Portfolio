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

describe("AdminNewsletterPage (Dynamic Pipeline)", () => {
  it("generates dynamic multi-page issue with charts, TOC, and page manager", async () => {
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

    const fullStudent = {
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
      if (url.endsWith("/admin/newsletters") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            id: "n1",
            title: "Annual Chronicle 2025–2026",
            subtitle: "Celebrating excellence",
            academic_year: "2025-2026",
            scope: "college",
            department: null,
            theme: "uiet_dark",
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
              spotlight: fullStudent,
              departments: [],
            },
            pages: [
              {
                id: "p1",
                order: 1,
                page_number: 0,
                type: "cover",
                title: "Annual Chronicle 2025–2026",
                data: { subtitle: "Celebrating excellence" },
              },
              {
                id: "p2",
                order: 2,
                page_number: 0,
                type: "toc",
                title: "Contents.",
                data: {
                  entries: [
                    { title: "Cohort Analytics & Insights", page: "01" },
                    { title: "Student Spotlight", page: "02" },
                  ],
                },
              },
              {
                id: "p3",
                order: 3,
                page_number: 1,
                type: "chart_stats",
                title: "Cohort Analytics & Insights",
                data: {
                  dept_pie: [{ name: "Computer Science", value: 1 }],
                  cgpa_pie: [{ name: "9.0+", value: 1 }],
                  dept_bar: [{ name: "Computer Science", projects: 1, honors: 1 }],
                  skills_bar: [{ name: "PyTorch", count: 1 }],
                },
              },
              {
                id: "p4",
                order: 4,
                page_number: 2,
                type: "spotlight",
                title: "Student Spotlight",
                data: { student: fullStudent },
              },
              {
                id: "p5",
                order: 5,
                page_number: 3,
                type: "achievement_page",
                title: "Computer Science",
                data: { department: "Computer Science", student_offset: 0, students: [fullStudent] },
              },
            ],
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

    await user.click(screen.getByRole("button", { name: /generate newsletter/i }));
    await waitFor(() => {
      expect(screen.getByText(/5 pages/i)).toBeInTheDocument();
      expect(screen.getAllByText(/contents\./i).length).toBeGreaterThanOrEqual(2);
      expect(screen.getAllByText(/cohort analytics & insights/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/national ai hackathon winner/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/\+ add custom page/i)).toBeInTheDocument();
    });
  });
});
