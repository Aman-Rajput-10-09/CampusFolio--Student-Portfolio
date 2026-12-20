import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { ContributionsPage } from "../pages/ContributionsPage";

const json = (body: unknown) => new Response(JSON.stringify(body), {
  headers: { "Content-Type": "application/json" },
});
const catalog = {
  "Clubs & societies": { group: "Events & Campus Life", fields: ["Club", "Participants"], layout: "event" },
  "GSoC & open source": { group: "Open Source & GSoC", fields: ["Contributor", "Organisation"], layout: "feature" },
  "Research grants": { group: "Research & Publications", fields: ["Investigators", "Amount"], layout: "research" },
};
afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });

it("switches to research fields and submits an attributed grant", async () => {
  const requests = vi.spyOn(globalThis, "fetch").mockImplementation(async () => json({ catalog, entries: [] }));
  render(<MemoryRouter><AuthProvider><ContributionsPage /></AuthProvider></MemoryRouter>);
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Submit Research & Publications" })).toBeEnabled()
  );
  fireEvent.click(screen.getByRole("button", { name: "Submit Research & Publications" }));
  fireEvent.change(screen.getByLabelText("Investigators"), { target: { value: "Lab team" } });
  fireEvent.change(screen.getByLabelText("Amount"), { target: { value: "INR 75000" } });
  fireEvent.change(screen.getByLabelText("Headline"), { target: { value: "Water sensors" } });
  fireEvent.change(screen.getByLabelText("Story"), { target: { value: "New field study." } });
  fireEvent.click(screen.getByText("Submit for review"));
  await screen.findByText("Sent for editorial review.");
  const call = requests.mock.calls.find(([, init]) => init?.method === "POST");
  expect(JSON.parse(String(call?.[1]?.body))).toMatchObject({
    status: "submitted", section: "Research grants", details: { Amount: "INR 75000" }
  });
});

it("requires feedback to return a submission and sends its current version", async () => {
  localStorage.setItem("campusfolio_token", "mock");
  const requests = vi.spyOn(globalThis, "fetch").mockImplementation(async url => String(url).includes("/auth/me")
    ? json({ role: "admin", full_name: "Editor" })
    : json({
      catalog, entries: [{
        author: "Member", entry: {
          section: "Clubs & societies", id: "abc", title: "Welcome event", version: 3, status: "submitted", details: {}
        }
      }]
    }));
  render(<MemoryRouter><AuthProvider><ContributionsPage /></AuthProvider></MemoryRouter>);
  const button = await screen.findByRole("button", { name: "Return for changes" });
  expect(button).toBeDisabled();
  fireEvent.change(screen.getByPlaceholderText(/Feedback required/), { target: { value: "Add dates" } });
  fireEvent.click(button);
  await screen.findByText("Returned for revision.");
  const call = requests.mock.calls.find(([, init]) => init?.method === "PATCH");
  expect(JSON.parse(String(call?.[1]?.body))).toEqual({ status: "returned", feedback: "Add dates", version: 3 });
});
