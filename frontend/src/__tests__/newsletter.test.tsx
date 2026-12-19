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

describe("AdminNewsletterPage (4-Step Wizard)", () => {
  it("walks step-by-step through Basics, Students, Extras, and Preview", async () => {
    const mockStudent = {
      student_id: "s1",
      full_name: "Maya Lin",
      email: "maya@univ.edu",
      roll_number: "CS-501",
      department: "Information Technology",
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
            departments: ["Information Technology"],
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
            title: "I.T. Annual Newsletter",
            subtitle: "Celebrating excellence",
            academic_year: "2025-2026",
            scope: "department",
            department: "Information Technology",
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
                title: "I.T. Annual Newsletter",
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
                  dept_pie: [{ name: "Information Technology", value: 1 }],
                  cgpa_pie: [{ name: "9.0+", value: 1 }],
                  dept_bar: [{ name: "Information Technology", projects: 1, honors: 1 }],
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
            ],
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/admin/newsletters")) {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { "Content-Type": "application/json" } },
        );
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

    // Step 1: Basics
    expect(screen.getByText(/step 1: set up your edition/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /next: pick students/i }));

    // Step 2: Pick Students
    await waitFor(() => {
      expect(screen.getByText(/step 2: which i\.t\. students/i)).toBeInTheDocument();
    });
    await user.click(screen.getByRole("button", { name: /next: add extras/i }));

    // Step 3: Extras -> Generate
    await waitFor(() => {
      expect(screen.getByText(/step 3: optional messages/i)).toBeInTheDocument();
    });
    await user.click(screen.getByRole("button", { name: /generate newsletter/i }));

    // Step 4: Preview & Save PDF
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /save as pdf \/ print/i })).toBeInTheDocument();
      expect(screen.getByText(/contents\./i)).toBeInTheDocument();
      expect(screen.getAllByText(/national ai hackathon winner/i).length).toBeGreaterThanOrEqual(1);
    });
  });
});
