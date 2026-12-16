// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, expect, it } from "vitest";

import { DocumentPath } from "@com.mgmtp.a12.formengine/formengine-core";
import type { ValueChanged } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel, GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { DocumentSelectors } from "../selectors/document.js";
import { Changelog, DocumentGraph } from "../state.js";

import { toComputedChanges } from "./toComputedChanges.js";

/** Only the parts `toComputedChanges` reads: the model id, and `cdmOnlyField` for `setField`. */
const DOCUMENT_MODEL = {
	header: { id: "NaturalPersonCDM" },
	content: {
		modelRoot: {
			type: "Group",
			id: "root",
			name: "root",
			repeatability: 1,
			elements: [
				{
					type: "Field",
					id: "field_cdmOnly",
					name: "cdmOnlyField",
					Field: { fieldType: { type: "StringType" } }
				}
			]
		}
	}
} as unknown as DocumentModel;

/**
 * What the computation produced; `getAssignedObject` reads the values back out of it. Cast because
 * `GroupInstance` types a field value as a scalar, while a real document holds the repeatable array
 * the paths index into: `cdmOnlyField[1]` yields `"x"`.
 */
const UPDATED_DOCUMENT = { businessPartner: [{ Gender: ["1"] }], cdmOnlyField: ["x"] } as unknown as GroupInstance;

function entry(docRef: string, path: string): [ValueChanged, DocumentSelectors.DocumentResult] {
	return [
		{ type: "ValueChanged", path: DocumentPath.fromString(path) },
		{ docRef, documentModelName: "NaturalPerson_Dm", targetInstancePath: path }
	];
}

describe("com.mgmtp.a12.relationshipengine-core.store.toComputedChanges", () => {
	// Without the flag, opening a form with a computation would look like an edit.
	it("marks a value landing on a real document as computed", () => {
		const changes = toComputedChanges(
			[entry("NaturalPerson/7", "businessPartner[1]/Gender[1]")],
			UPDATED_DOCUMENT,
			false,
			DOCUMENT_MODEL
		);

		expect(changes).toHaveLength(1);
		expect(Changelog.DocChanged.isInstance(changes[0])).toBe(true);
		expect(changes[0]).toMatchObject({
			docRef: "NaturalPerson/7",
			documentModelName: "NaturalPerson_Dm",
			value: "1",
			computed: true
		});
	});

	// Root values already have the cdmRootComputed entry; a second marker would be redundant.
	it("keeps values landing on the CDM root in the cdmRootComputed entry", () => {
		const changes = toComputedChanges(
			[entry(DocumentGraph.ROOT_DOC_REF, "cdmOnlyField[1]")],
			UPDATED_DOCUMENT,
			false,
			DOCUMENT_MODEL
		);

		expect(changes).toHaveLength(1);
		expect(Changelog.CdmRootComputed.isInstance(changes[0])).toBe(true);
		expect(changes[0]).not.toHaveProperty("computed");
		expect(changes[0]).toMatchObject({ document: { cdmOnlyField: "x" } });
	});
});
