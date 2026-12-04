import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FormBuilderApp } from "../FormBuilderApp";

describe("FormBuilderApp component", () => {
  it("reveals conditional fields dynamically, validates steps, and completes onboarding wizard", async () => {
    const user = userEvent.setup();
    render(<FormBuilderApp />);

    // Initially Personal -> Company Name should be hidden
    expect(screen.queryByLabelText(/company name/i)).not.toBeInTheDocument();

    // Switch to Business -> Company Name & Team Size appear
    await user.selectOptions(screen.getByLabelText(/account type/i), "Business");
    expect(screen.getByLabelText(/company name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/team size/i)).toBeInTheDocument();

    // Trying to continue with empty required fields triggers alerts
    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(screen.getAllByRole("alert").length).toBeGreaterThan(0);

    // Fill Step 1 and advance
    await user.type(screen.getByLabelText(/full name/i), "Priya Sharma");
    await user.type(screen.getByLabelText(/work email/i), "priya@acme.io");
    await user.type(screen.getByLabelText(/company name/i), "Acme Labs");
    await user.type(screen.getByLabelText(/team size/i), "40");
    await user.click(screen.getByRole("button", { name: /continue/i }));

    // Step 2: check invoice toggle to reveal Tax ID
    expect(screen.queryByLabelText(/gst \/ vat tax id/i)).not.toBeInTheDocument();
    await user.click(screen.getByLabelText(/require gst \/ vat tax invoice/i));
    await user.type(screen.getByLabelText(/gst \/ vat tax id/i), "29ABCDE1234F1Z5");
    await user.click(screen.getByRole("button", { name: /continue/i }));

    // Step 3: accept terms and submit
    await user.click(screen.getByLabelText(/i confirm the entered details/i));
    await user.click(screen.getByRole("button", { name: /submit onboarding/i }));

    const receipt = screen.getByTestId("wizard-submission-receipt");
    expect(receipt).toHaveTextContent("Acme Labs");
    expect(receipt).toHaveTextContent("29ABCDE1234F1Z5");
  });

  it("adds custom fields in Schema Builder and reflects them in the JSON Schema tab", async () => {
    const user = userEvent.setup();
    render(<FormBuilderApp />);

    await user.click(screen.getByRole("tab", { name: /schema builder/i }));
    await user.type(screen.getByLabelText(/field label/i), "GitHub Profile");
    await user.click(screen.getByRole("button", { name: /add field/i }));

    expect(screen.getByText("GitHub Profile")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /json schema/i }));
    expect(screen.getByTestId("json-schema-output")).toHaveTextContent(
      "GitHub Profile"
    );
  });
});
