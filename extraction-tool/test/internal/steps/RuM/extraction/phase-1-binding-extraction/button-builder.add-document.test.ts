// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import type {
	ComponentConfiguration,
	ModificationConfiguration
} from "../../../../../../src/internal/steps/binding/binding-model.js";
import { buildButtonsForComponent } from "../../../../../../src/internal/steps/RuM/extraction/phase-1-binding-extraction/button-builder.js";
import type { ComponentKind } from "../../../../../../src/internal/steps/RuM/extraction/types.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeComponent(name: string, overrides?: Record<string, unknown>): ComponentConfiguration {
	return {
		name,
		id: `test-${name.toLowerCase()}`,
		models: [{ name: "CandidateOverview", use: "candidate" }],
		...overrides
	} as ComponentConfiguration;
}

function makeComponentWithLink(name: string): ComponentConfiguration {
	return {
		name,
		id: `test-${name.toLowerCase()}`,
		models: [
			{ name: "CandidateOverview", use: "candidate" },
			{ name: "LinkForm", use: "link" }
		]
	};
}

// ---------------------------------------------------------------------------
// buildButtonsForComponent — event naming (Q66)
// ---------------------------------------------------------------------------

describe("buildButtonsForComponent", () => {
	it("should return empty array for DropDownSelection when no link form model", () => {
		const comp = makeComponent("DropDownSelection");
		const kind: ComponentKind = {
			kind: "DropDownSelection",
			component: comp
		};
		const buttons = buildButtonsForComponent(kind);

		expect(buttons).toHaveLength(0);
	});

	it("should emit native policy-holder event_add_document shape that replaced manual override 2", () => {
		const comp = makeComponent("DropDownSelection");
		const kind: ComponentKind = {
			kind: "DropDownSelection",
			component: comp
		};
		const modConfig: ModificationConfiguration = {
			extendParentActivityDescriptor: true,
			addButtonLabel: [
				{ locale: "en", text: "Add new Policy Holder" },
				{ locale: "de", text: "Neuen Policeninhaber hinzufügen" }
			]
		};
		const buttons = buildButtonsForComponent(kind, modConfig);

		expect(buttons).toEqual([
			{
				event: "event_add_document",
				icon: { name: "add" },
				labelHidden: true,
				label: [
					{ locale: "en", text: "Add new Policy Holder" },
					{ locale: "de", text: "Neuen Policeninhaber hinzufügen" }
				]
			}
		]);
	});

	it("should emit event_edit_link_document for DropDownSelection with resolved link form model", () => {
		const comp = makeComponentWithLink("DropDownSelection");
		const kind: ComponentKind = {
			kind: "DropDownSelection",
			component: comp
		};
		const buttons = buildButtonsForComponent(kind, undefined, "LinkForm");

		expect(buttons).toEqual([
			{
				event: "event_edit_link_document",
				icon: { name: "description" },
				labelHidden: true,
				label: [
					{ locale: "en", text: "Edit additional properties" },
					{ locale: "de", text: "Zusätzliche Eigenschaften bearbeiten" }
				]
			}
		]);
	});

	it("should emit event_edit_link_document for DropDownSelection with extendParentActivityDescriptor and link form", () => {
		const comp = makeComponentWithLink("DropDownSelection");
		const kind: ComponentKind = {
			kind: "DropDownSelection",
			component: comp
		};
		const modConfig: ModificationConfiguration = {
			extendParentActivityDescriptor: true,
			addButtonLabel: [{ locale: "en", text: "Add new Policy Holder" }]
		};
		const buttons = buildButtonsForComponent(kind, modConfig, "LinkForm");

		expect(buttons.map((button) => button.event)).toEqual(["event_edit_link_document", "event_add_document"]);
	});
});
