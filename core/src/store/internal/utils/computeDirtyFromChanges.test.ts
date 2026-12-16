// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, expect, it } from "vitest";

import type { Changelog } from "../state.js";

import { computeDirtyFromChanges, marksActivityDirty } from "./computeDirtyFromChanges.js";

function docChanged(overrides: Partial<Changelog.DocChanged.FieldPatch> = {}): Changelog.DocChanged.FieldPatch {
	return {
		kind: "docChanged",
		docRef: "NaturalPerson/7",
		documentModelName: "NaturalPerson_Dm",
		path: [{ elementName: "firstName", index: 1 }],
		value: "Sundar",
		...overrides
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.marksActivityDirty", () => {
	it("counts a field the user typed", () => {
		expect(marksActivityDirty(docChanged())).toBe(true);
	});

	// Computations fire on load, so counting this would dirty a form the user merely opened.
	it("ignores a value the SCDM computation wrote back", () => {
		expect(marksActivityDirty(docChanged({ computed: true }))).toBe(false);
	});

	it("ignores an entry seeded from the parent", () => {
		expect(marksActivityDirty(docChanged({ inherited: true }))).toBe(false);
	});

	it.each([["cdmRootComputed"], ["subDocumentGraphAdded"]])("ignores the %s cache", (kind) => {
		expect(marksActivityDirty({ kind } as Changelog.Change)).toBe(false);
	});

	it("turns dirty only once a user edit joins the computed entries", () => {
		const changes = [docChanged({ computed: true }), docChanged({ computed: true, value: "1" })];

		expect(computeDirtyFromChanges(changes)).toBe(false);
		expect(computeDirtyFromChanges([...changes, docChanged()])).toBe(true);
	});
});
