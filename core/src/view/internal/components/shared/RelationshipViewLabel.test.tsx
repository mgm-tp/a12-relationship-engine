// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { render, screen } from "@testing-library/react";
import { ThemeProvider } from "styled-components";
import { test, expect, describe } from "vitest";

import { DataRoles, getBaseTheme } from "@com.mgmtp.a12.widgets/widgets-core";

import { RelationshipViewLabel } from "./RelationshipViewLabel.js";

const baseTheme = getBaseTheme();

function renderLabel(hidden: boolean): void {
	render(
		<ThemeProvider theme={baseTheme}>
			<RelationshipViewLabel label="Components" hidden={hidden} />
		</ThemeProvider>
	);
}

describe("RelationshipViewLabel", () => {
	test("renders the label as a visible label", () => {
		renderLabel(false);

		expect(screen.getByText("Components").tagName).toBe("LABEL");
	});

	test("renders a hidden label as screen reader text", () => {
		renderLabel(true);

		const text = screen.getByText("Components");

		expect(text.getAttribute("data-role")).toBe(DataRoles.HiddenText);
		expect(text.closest("label")).toBeNull();
	});
});
