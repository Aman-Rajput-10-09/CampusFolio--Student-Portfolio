import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NotificationBell } from "../components/NotificationBell";
import { setStoredToken } from "../lib/api";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("NotificationBell", () => {
  it("loads unread notifications, opens the panel, and marks all read", async () => {
    setStoredToken("fake-jwt");
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes("/notifications/read-all") && init?.method === "POST") {
        return new Response(null, { status: 204 });
      }
      if (url.includes("/notifications")) {
        return new Response(
          JSON.stringify({
            unread_count: 1,
            items: [
              {
                id: "n1",
                kind: "notice",
                title: "Notice: Hackathon Briefing",
                message: "Posted by Prof. Dr. Amandeep Verma",
                link: "/notices#abc",
                is_read: false,
                created_at: new Date().toISOString(),
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>
    );

    const bell = screen.getByRole("button", { name: /notifications/i });
    await waitFor(() => {
      expect(bell).toHaveTextContent("1");
    });

    await user.click(bell);
    expect(screen.getByText("Notice: Hackathon Briefing")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /mark all read/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/notifications/read-all"),
        expect.objectContaining({ method: "POST" })
      );
    });
  });
});
