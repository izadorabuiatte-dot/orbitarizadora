import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: { currentUser: null as null | { uid: string } },
}));

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ user: { id: "guest-user" } }),
}));

vi.mock("@/lib/firebase", () => ({
  auth: mocks.auth,
}));

import { AstrologerChat } from "@/components/astrologer-chat";

describe("AstrologerChat", () => {
  beforeEach(() => {
    mocks.auth.currentUser = null;
  });

  it("requires a Firebase account before showing chat controls", () => {
    render(
      <MemoryRouter>
        <AstrologerChat defaultOpen />
      </MemoryRouter>,
    );

    expect(screen.getByText("Entre com sua conta Google para conversar com o astrólogo.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Entrar" }).getAttribute("href")).toBe("/entrar");
    expect(screen.queryByRole("textbox")).toBeNull();
  });
});
