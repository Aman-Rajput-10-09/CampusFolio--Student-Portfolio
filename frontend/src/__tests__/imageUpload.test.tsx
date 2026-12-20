import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "../context/AuthContext";

function Upload() {
  const { user, updateAvatar } = useAuth();
  return <>
    <input type="file" aria-label="Photo" onChange={e => updateAvatar(e.target.files![0])} />
    <span>{user?.avatar_url}</span>
  </>;
}

afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });

it("uploads multipart data through the signed-in API and displays the saved delivery URL", async () => {
  const url = "https://res.cloudinary.com/test/image/upload/v1/campusfolio/avatars/demo.jpg";
  const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async input =>
    Response.json({ avatar_url: String(input).endsWith("/avatar") ? url : null }));
  render(<AuthProvider><Upload /></AuthProvider>);
  localStorage.setItem("campusfolio_token", "test-token");
  const file = new File(["test"], "photo.jpg", { type: "image/jpeg" });
  fireEvent.change(screen.getByLabelText("Photo"), { target: { files: [file] } });
  expect(await screen.findByText(url)).toBeInTheDocument();
  const [endpoint, request] = fetch.mock.calls[0];
  expect(String(endpoint)).toMatch(/\/auth\/me\/avatar$/);
  expect(request?.method).toBe("POST");
  expect(request?.headers).toEqual({ Authorization: "Bearer test-token" });
  expect((request?.body as FormData).get("file")).toBe(file);
});
