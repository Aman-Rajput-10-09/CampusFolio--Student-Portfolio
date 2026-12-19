import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Avatar } from "../components/Avatar";
import { AvatarPicker } from "../components/AvatarPicker";
import { AVATAR_PRESETS, getFallbackAvatar, isUploadedPhoto } from "../lib/avatars";

describe("Avatar fallback & picker", () => {
  it("renders a deterministic illustrated avatar when no image is uploaded", () => {
    render(<Avatar name="Priya Sharma" />);
    const img = screen.getByRole("img", { name: /priya sharma profile photo/i });
    expect(img).toHaveAttribute("src", getFallbackAvatar("Priya Sharma"));
    expect(AVATAR_PRESETS.some((p) => p.url === img.getAttribute("src"))).toBe(true);
  });

  it("distinguishes uploaded photos from preset avatars", () => {
    expect(isUploadedPhoto("/uploads/me.png")).toBe(true);
    expect(isUploadedPhoto("/assets/portraits/dev.svg")).toBe(false);
    expect(isUploadedPhoto(null)).toBe(false);
  });

  it("lets users pick a nameless avatar option or shuffle randomly", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<AvatarPicker value="/assets/portraits/dev.svg" onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: /choose avatar option 8/i }));
    expect(onChange).toHaveBeenCalledWith(AVATAR_PRESETS[7].url);
    expect(screen.queryByText("Meera")).toBeNull();

    await user.click(screen.getByRole("button", { name: /random/i }));
    expect(onChange).toHaveBeenCalledTimes(2);
    const randomPick = onChange.mock.calls[1][0];
    expect(AVATAR_PRESETS.some((p) => p.url === randomPick)).toBe(true);
  });
});
