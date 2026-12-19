import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
  it("lists editions on dashboard with Create Blank and Build annual issue actions", async () => {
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
      expect(screen.getByRole("button", { name: /build annual issue/i })).toBeInTheDocument();
    });
  });

  it("reviews the department before creating a draft with selected lead stories", async () => {
    const json = (body: unknown) => new Response(JSON.stringify(body), {
      headers: { "Content-Type": "application/json" }
    });
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(json([]))
      .mockResolvedValueOnce(json({
        catalog: { "Research grants": { group: "Research Scholar", fields: ["Investigators", "Funding agency"], layout: "research" },
          "Student directory": { group: "Portfolio", fields: [], layout: "directory" } },
        version: "review-1", students: 30, faculty: 4, missing_cgpa: 5,
        sections: { "Project showcase": [{ key: "project:1", requires_approval: true, suggested: true, title: "Robotics", credit: "Team", body: "" }] }
      }))
      .mockResolvedValueOnce(json({ id: "annual" }));
    render(<MemoryRouter><AuthProvider><NewsletterEditionsPage /></AuthProvider></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: /build annual issue/i }));
    fireEvent.click(screen.getByRole("button", { name: /review coverage/i }));
    fireEvent.click(await screen.findByText(/Project showcase/));
    expect(screen.getByLabelText("Lead story")).toBeDisabled();
    expect(screen.getByLabelText("Approve for this issue")).not.toBeChecked();
    fireEvent.click(screen.getByLabelText("Approve for this issue"));
    fireEvent.click(screen.getByLabelText("Lead story"));
    const search = screen.getByRole("searchbox", { name: "Search sections and fields" });
    fireEvent.change(search, { target: { value: "unknown" } });
    expect(screen.getByText(/No matching sections/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Clear search"));
    fireEvent.click(screen.getByText(/Research Scholar ·/));
    fireEvent.click(screen.getByRole("button", { name: "Add story to Research grants" }));
    expect(screen.getByRole("button", { name: /review draft plan/i })).toBeDisabled();
    fireEvent.click(screen.getByText(/Finish or remove story/));
    expect(document.activeElement).toHaveAttribute("id", "story-0");
    fireEvent.change(screen.getByPlaceholderText("Headline"), { target: { value: "Network grant" } });
    fireEvent.change(screen.getByPlaceholderText("Investigators"), { target: { value: "Test author" } });
    fireEvent.change(screen.getByLabelText("Funding agency"), { target: { value: "Lab fund" } });
    fireEvent.change(screen.getByPlaceholderText("Approved text"), { target: { value: "Awarded" } });
    fireEvent.click(screen.getByLabelText("Student directory"));
    fireEvent.click(screen.getByRole("button", { name: /review draft plan/i }));
    expect(screen.getByText("3 sections with content")).toBeInTheDocument();
    expect(screen.queryByText("Student directory")).not.toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByLabelText("Lead story")).toBeChecked();
    expect(screen.getByDisplayValue("Network grant")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /review draft plan/i }));
    fireEvent.click(screen.getByRole("button", { name: /create & open studio/i }));
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(3));
    const payload = JSON.parse(String(fetch.mock.calls[2][1]?.body));
    expect(payload.omitted_sections).toEqual(["Student directory"]);
    expect(payload.contributions[0].details).toEqual({ "Funding agency": "Lab fund" });
    expect(payload.approved).toEqual(["project:1"]);
    expect(payload.featured).toEqual(["project:1"]);
    expect(payload.reviewed_version).toBe("review-1");
    expect(payload.top_n).toBeUndefined();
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

    const requests = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/validate")) {
        return new Response(JSON.stringify({ issue_count: 1, issues: [
          { page_id: "pg-1", page_title: "Cover", message: "Text overflows.", suggestion: "Reduce font size." }
        ] }), { headers: { "Content-Type": "application/json" } });
      }
      if (url.endsWith("/ai-assist")) {
        return new Response(JSON.stringify({
          assistant_message: "Center one heading.",
          operations: [{ op: "update_element", page_id: "pg-1", element_id: "el-1", style: { text_align: "center" } }],
          edition: { doc_version: 1 }, validation: { issues: [], issue_count: 0, is_valid: true }
        }), { headers: { "Content-Type": "application/json" } });
      }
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
    fireEvent.click(screen.getByRole("button", { name: "Check layout" }));
    fireEvent.click(await screen.findByRole("button", { name: /Reduce font size/ }));
    fireEvent.click(screen.getByRole("button", { name: "Studio guide" }));
    fireEvent.click(screen.getByRole("button", { name: "Open design assistant" }));
    const input = screen.getByPlaceholderText("Ask AI to edit or add...");
    fireEvent.change(input, { target: { value: "Center headings on this page" } });
    fireEvent.submit(input.closest("form")!);
    const apply = await screen.findByRole("button", { name: /apply changes/i });
    expect(requests.mock.calls.some(([url]) => String(url).endsWith("/operations"))).toBe(false);
    fireEvent.click(apply);
    await waitFor(() => expect(requests.mock.calls.some(([url]) => String(url).endsWith("/operations"))).toBe(true));
  });
});
