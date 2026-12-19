import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { LoginPage } from "../pages/LoginPage";
import { RegisterPage } from "../pages/RegisterPage";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("Auth pages", () => {
  it("submits student registration and shows pending approval message", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/auth/registration-options")) {
        return new Response(
          JSON.stringify({ departments: ["Information Technology"] }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          id: "u1",
          email: "alice@univ.edu",
          full_name: "Alice Johnson",
          role: "student",
          status: "pending_approval",
          created_at: "2026-12-19T10:00:00Z",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      );
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/department/i)).toHaveValue("Information Technology");
    await user.type(screen.getByLabelText(/full name/i), "Alice Johnson");
    await user.type(screen.getByLabelText(/university email/i), "alice@univ.edu");
    await user.type(screen.getByLabelText(/password/i), "Password123!");
    await user.type(screen.getByLabelText(/roll number/i), "UE268001");
    await user.click(screen.getByRole("button", { name: /submit for admin verification/i }));

    await waitFor(() => {
      expect(screen.getByText(/registration submitted/i)).toBeInTheDocument();
      expect(screen.getByText(/pending approval/i)).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/auth/register"),
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining('"department":"Information Technology"'),
      })
    );
  });

  it("shows pending approval error when signing in before admin verification", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          detail: "Your account is pending approval by an administrator.",
        }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      )
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/email address/i), "alice@univ.edu");
    await user.type(screen.getByLabelText(/password/i), "Password123!");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/pending approval/i);
    });
  });
});
