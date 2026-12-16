// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import { ATTACHMENT_USAGE_TYPE } from "../../../../../../src/internal/steps/RuM/extraction/constants.js";
import {
	findElementById,
	getGroupUsageType,
	deserializeReferencedModel
} from "../../../../../../src/internal/steps/RuM/extraction/phase-3-overview-structure/referenced-document-model-lookup.js";
import DummyTDM from "../../../../../__fixtures__/shared/document-models/DummyTDM.json" with { type: "json" };
import TestDocumentLookup from "../../../../../__fixtures__/shared/document-models/TestDocument-lookup.json" with { type: "json" };
import TypeDefDM from "../../../../../__fixtures__/shared/document-models/TypeDefDM.json" with { type: "json" };

const noOpResolveModel = (_id: string): unknown => undefined;

describe("deserializeReferencedModel", () => {
	it("round-trips a workspace DM JSON object into a DocumentModel", () => {
		const dm = deserializeReferencedModel(TestDocumentLookup, noOpResolveModel);
		expect(dm.content.modelRoot.type).toBe("Group");
	});

	it("succeeds when the DM has a TypeDefType field resolved via an external TDM", () => {
		const resolveModel = (id: string): unknown => (id === "DummyTDM" ? DummyTDM : undefined);
		expect(() => deserializeReferencedModel(TypeDefDM, resolveModel)).not.toThrow();
	});

	it("returns a DocumentModel with the TypeDefType field findable by id", () => {
		const resolveModel = (id: string): unknown => (id === "DummyTDM" ? DummyTDM : undefined);
		const dm = deserializeReferencedModel(TypeDefDM, resolveModel);
		const element = findElementById(dm, "field_typedef_01");
		expect(element?.id).toBe("field_typedef_01");
		expect(element?.name).toBe("location");
	});
});

describe("getGroupUsageType", () => {
	it("returns the usageType for an attachment Group element — casing must be lowercase 'attachment'", () => {
		const dm = deserializeReferencedModel(TestDocumentLookup, noOpResolveModel);
		const usageType = getGroupUsageType(dm, "G_attachment");
		expect(
			usageType,
			`Expected usageType to be 'attachment' (lowercase) but got '${usageType}' — casing mismatch`
		).toBe(ATTACHMENT_USAGE_TYPE);
	});
});
