import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { NewsletterEditionsPage } from "../pages/NewsletterEditionsPage";
import { NewsletterStudioPage } from "../pages/NewsletterStudioPage";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("Newsletter Design Studio", () => {
  it("lists editions on dashboard with Create Blank and Generate with AI actions", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          {
            id: "ed-1",
            title: "I.T. Annual Newsletter 2026-27",
            academic_year: "2026-27",
            department: "Information Technology",
            theme: "uiet_dark",
            status: "draft",
            schema_version: 2,
            doc_version: 3,
            page_count: 8,
            created_at: "2026-12-20T00:00:00Z",
            updated_at: "2026-12-20T00:00:00Z",
          },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <NewsletterEditionsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("I.T. Annual Newsletter 2026-27")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /new blank edition/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /generate with ai/i })).toBeInTheDocument();
    });
  });

  it("renders the 3-pane Studio editor with page thumbnails, canvas, and controls", async () => {
    const mockTheme = {
      name: "UIET Dark",
      key: "uiet_dark",
      primary_color: "#C9F0F3",
      secondary_color: "#60BCE8",
      background_color: "#141618",
      surface_color: "#1C2228",
      text_color: "#FFFFFF",
      muted_text_color: "#C8D1D9",
      heading_font: "Plus Jakarta Sans",
      body_font: "Inter",
    };

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/admin/studio/editions/ed-1")) {
        return new Response(
          JSON.stringify({
            id: "ed-1",
            title: "I.T. Annual Studio",
            subtitle: "",
            academic_year: "2026-27",
            department: "Information Technology",
            theme: "uiet_dark",
            status: "draft",
            schema_version: 2,
            doc_version: 1,
            created_at: "2026-12-20T00:00:00Z",
            updated_at: "2026-12-20T00:00:00Z",
            document: {
              schema_version: 2,
              title: "I.T. Annual Studio",
              subtitle: "",
              academic_year: "2026-27",
              department: "Information Technology",
              theme: mockTheme,
              pages: [
                {
                  id: "pg-1",
                  title: "Cover Page",
                  width_mm: 210,
                  height_mm: 297,
                  orientation: "portrait",
                  background: { type: "solid", color: "#141618" },
                  show_in_toc: false,
                  page_number: 0,
                  elements: [
                    {
                      id: "el-1",
                      type: "heading",
                      position: { x: 0.1, y: 0.1 },
                      size: { width: 0.8, height: 0.1 },
                      rotation: 0,
                      z_index: 2,
                      locked: false,
                      content: "Welcome IT 2026",
                      meta: {},
                      style: {
                        font_family: "Plus Jakarta Sans",
                        font_size: 28,
                        font_weight: 800,
                        font_style: "normal",
                        text_align: "left",
                        color: "#FFFFFF",
                        background_color: "transparent",
                        border_width: 0,
                        border_color: "transparent",
                        border_radius: 0,
                        opacity: 1,
                        padding: 0,
                        line_height: 1.2,
                        letter_spacing: 0,
                        object_fit: "cover",
                      },
                    },
                  ],
                },
              ],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/admin/studio/themes")) {
        return new Response(JSON.stringify([mockTheme]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    render(
      <MemoryRouter initialEntries={["/admin/newsletters/studio/ed-1"]}>
        <AuthProvider>
          <Routes>
            <Route path="/admin/newsletters/studio/:id" element={<NewsletterStudioPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText("Welcome IT 2026").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByRole("button", { name: /export pdf/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /publish/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /ai bot/i })).toBeInTheDocument();
    });
  });
});
