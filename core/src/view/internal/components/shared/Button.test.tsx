// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { PropsWithChildren } from "react";

import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { ThemeProvider } from "styled-components";
import { vi, test, expect, describe } from "vitest";

import {
	type Locale,
	defaultDataFormats,
	defaultValueConversion,
	defaultLocalizerFactory
} from "@com.mgmtp.a12.utils/utils-localization";
import { LocalizerContext, type LocalizerContextProps } from "@com.mgmtp.a12.utils/utils-localization-react";
import { DataRoles, getBaseTheme } from "@com.mgmtp.a12.widgets/widgets-core";

import type { RelationshipUiModel } from "../../../../models/index.js";

import { ButtonNG } from "./Button.js";

const baseTheme = getBaseTheme();

const TRIGGER_LABEL = "Cancel Assignment";
const DIALOG_TITLE = "Cancel Assignment Change";
const DIALOG_MESSAGE = "Canceling will revert changes done in the dialog. Are you sure?";

/** Labels of the dialog's own buttons, resolved from `relationshipengine.dialog.confirmation`. */
const CONFIRM_LABEL = "OK";
const DISMISS_LABEL = "Cancel";

const CONFIRMATION: RelationshipUiModel.ButtonConfirmation = {
	title: [{ locale: "en", text: DIALOG_TITLE }],
	message: [{ locale: "en", text: DIALOG_MESSAGE }]
};

function buildButtonElement(overrides?: Partial<RelationshipUiModel.ButtonElement>): RelationshipUiModel.ButtonElement {
	return {
		event: "event_cancel_edit_modal",
		label: [{ locale: "en", text: TRIGGER_LABEL }],
		...overrides
	};
}

function TestWrapper({ children }: PropsWithChildren) {
	const locale: Locale = { language: "en", country: "US" };
	const dataFormats = defaultDataFormats(locale);
	const conversion = defaultValueConversion(dataFormats);
	const localizerContextValue: LocalizerContextProps = {
		locale,
		dataFormats,
		conversion,
		localizer: defaultLocalizerFactory({ locale, conversion, dataFormats })
	};

	return (
		<ThemeProvider theme={baseTheme}>
			<LocalizerContext.Provider value={localizerContextValue}>{children}</LocalizerContext.Provider>
		</ThemeProvider>
	);
}

function renderButton(buttonElement: RelationshipUiModel.ButtonElement, onClick: () => void): void {
	render(<ButtonNG buttonElement={buttonElement} onClick={onClick} />, { wrapper: TestWrapper });
}

/** Renders a button carrying {@link CONFIRMATION} and clicks it, leaving the dialog open. */
async function openConfirmation(onClick: () => void = vi.fn()): Promise<HTMLElement> {
	renderButton(buildButtonElement({ confirmation: CONFIRMATION }), onClick);
	await userEvent.click(screen.getByRole("button", { name: TRIGGER_LABEL }));

	return screen.getByRole("dialog");
}

describe("com.mgmtp.a12.relationshipengine-core.view.internal.components.shared.Button", () => {
	test("invokes the action directly when the button carries no confirmation", async () => {
		const onClick = vi.fn();

		renderButton(buildButtonElement(), onClick);
		await userEvent.click(screen.getByRole("button", { name: TRIGGER_LABEL }));

		expect(onClick).toHaveBeenCalledTimes(1);
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	test("opens the confirmation dialog and defers the action", async () => {
		const onClick = vi.fn();
		const dialog = await openConfirmation(onClick);

		expect(within(dialog).getByText(DIALOG_TITLE)).toBeTruthy();
		expect(within(dialog).getByText(DIALOG_MESSAGE)).toBeTruthy();
		expect(onClick).not.toHaveBeenCalled();
	});

	test("presents the dialog as a warning", async () => {
		const dialog = await openConfirmation();

		expect(within(dialog).getByText("warning_amber")).toBeTruthy();
	});

	test("renders a single footer holding the right-aligned button group", async () => {
		const dialog = await openConfirmation();

		const footers = dialog.querySelectorAll(`[data-role="${DataRoles.Contentbox.Footer}"]`);
		const buttonGroup = footers[0]?.querySelector(`[data-role="${DataRoles.ButtonGroup}"]`);

		expect(footers).toHaveLength(1);
		expect(buttonGroup?.className).toContain("button-group--right");
	});

	test("styles the confirm button primary destructive and the dismiss button secondary", async () => {
		const dialog = await openConfirmation();

		const confirm = within(dialog).getByRole("button", { name: CONFIRM_LABEL });
		const dismiss = within(dialog).getByRole("button", { name: DISMISS_LABEL });

		expect(confirm.className).toContain("button--primary");
		expect(confirm.className).toContain("button--destructive");
		expect(dismiss.className).toContain("button--secondary");
		expect(dismiss.className).not.toContain("button--destructive");
	});

	test("invokes the action and closes the dialog on confirm", async () => {
		const onClick = vi.fn();
		const dialog = await openConfirmation(onClick);

		await userEvent.click(within(dialog).getByRole("button", { name: CONFIRM_LABEL }));

		expect(onClick).toHaveBeenCalledTimes(1);
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	test("leaves the action untouched and closes the dialog on dismiss", async () => {
		const onClick = vi.fn();
		const dialog = await openConfirmation(onClick);

		await userEvent.click(within(dialog).getByRole("button", { name: DISMISS_LABEL }));

		expect(onClick).not.toHaveBeenCalled();
		expect(screen.queryByRole("dialog")).toBeNull();
	});
});
