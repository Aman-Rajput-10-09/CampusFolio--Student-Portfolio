import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { StudentDirectoryPage } from "../pages/StudentDirectoryPage";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("StudentDirectoryPage", () => {
  it("lists peer portfolios and opens the privacy-safe detail modal", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/students/directory/s2")) {
        return new Response(
          JSON.stringify({
            student_id: "s2",
            full_name: "Bob Das",
            department: "Electronics",
            year_of_study: 3,
            headline: "Robotics Builder",
            bio: "Designing autonomous rovers.",
            skills: ["C++", "ROS2"],
            project_count: 1,
            achievement_count: 0,
            projects: [
              {
                id: "p1",
                title: "Rover Bot",
                description: "SLAM rover built on ROS2.",
                tech_stack: ["C++", "ROS2"],
              },
            ],
            achievements: [],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify([
          {
            student_id: "s2",
            full_name: "Bob Das",
            department: "Electronics",
            year_of_study: 3,
            headline: "Robotics Builder",
            skills: ["C++", "ROS2"],
            project_count: 1,
            achievement_count: 0,
          },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <StudentDirectoryPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Bob Das")).toBeInTheDocument();
      expect(screen.getByText("ROS2")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /view portfolio/i }));
    await waitFor(() => {
      expect(screen.getByText("Rover Bot")).toBeInTheDocument();
      expect(screen.getByText(/designing autonomous rovers/i)).toBeInTheDocument();
    });
  });
});
