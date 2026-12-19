import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { roleHome } from "../components/ProtectedRoute";
import { CampusFeed, NoticeBoard } from "../pages/Campus";

const json = (data: unknown) => new Response(JSON.stringify(data), {
  headers: { "Content-Type": "application/json" },
});
function mount(role: string, page: React.ReactNode, data: unknown) {
  localStorage.setItem("campusfolio_token", "mock");
  const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async url =>
    json(String(url).endsWith("/auth/me") ? { role, full_name: "Reader" } : String(url).includes("/notices") && !Array.isArray(data) ? [] : data));
  render(<MemoryRouter><AuthProvider>{page}</AuthProvider></MemoryRouter>);
  return fetch;
}
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); localStorage.clear(); });

it("shows projects with safe links and filters the campus feed", async () => {
  const fetch = mount("faculty", <CampusFeed />, { posts: [{
    kind: "project", avatar_url: "/uploads/me.jpg", author_name: "Student", title: "Weather station", category: "project",
    shared_at: new Date().toISOString(), tech_stack: ["Python"], live_url: "https://example.org",
    repo_url: "javascript:void(0)",
  }] });
  expect(await screen.findByText("Open live demo")).toHaveAttribute("href", "https://example.org");
  const avatar = screen.getByAltText("Student profile photo");
  expect(avatar).toHaveAttribute("src", "/uploads/me.jpg");
  fireEvent.error(avatar);
  expect(avatar.getAttribute("src")).toMatch(/^\/assets\/portraits\/[a-z]+\.svg$/);
  expect(screen.queryByText("View source code")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /internships/i }));
  await waitFor(() => expect(fetch.mock.calls.some(([url]) => String(url).includes("topic=internships"))).toBe(true));
});

it.each(["faculty", "admin"])("allows %s to post a custom duration without entering attribution", async role => {
  const fetch = mount(role, <NoticeBoard />, []);
  fireEvent.click(await screen.findByRole("button", { name: "New notice" }));
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Workshop" } });
  fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Register today" } });
  fireEvent.change(screen.getByLabelText(/Keep visible/), { target: { value: "custom" } });
  fireEvent.change(screen.getByLabelText("Number of days"), { target: { value: "12" } });
  fireEvent.click(screen.getByText("Post notice"));
  await screen.findByText("Notice posted.");
  const post = fetch.mock.calls.find(([, init]) => init?.method === "POST");
  expect(JSON.parse(String(post?.[1]?.body))).toEqual({ title: "Workshop", body: "Register today", days: 12 });
});

it("shows signed notices to students and expires them while open", async () => {
  vi.useFakeTimers();
  const now = Date.now();
  const notice = { title: "Exam", body: "Bring ID", author_name: "A Nair", designation: "Professor",
    posted_at: new Date(now - 86400000).toISOString(), expires_at: new Date(now + 2000).toISOString() };
  await act(async () => {
    mount("student", <NoticeBoard />, [{ ...notice, id: "1" },
      { ...notice, id: "2", title: "Talk", expires_at: new Date(now + 10000).toISOString() }]);
  });
  expect(screen.getAllByText("Professor")).toHaveLength(2);
  expect(screen.queryByText("New notice")).toBeNull();
  await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
  expect(screen.queryByText("Exam")).toBeNull();
  expect(screen.getByText("Talk")).toBeInTheDocument();
});

it("opens the feed for students and faculty and preserves admin entry", () => {
  expect(roleHome("student")).toBe("/campus");
  expect(roleHome("faculty")).toBe("/campus");
  expect(roleHome("admin")).toBe("/admin");
});
