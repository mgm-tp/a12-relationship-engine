/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

import { it, expect, describe } from "vitest";

import type { DocumentModel, GroupInstance, EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { getNearestDocRef, getDocRefByCddPath } from "./cddDocRef.js";

function plainGroup(name: string, elements: DocumentModel.Element[] = [], repeatability = 1): DocumentModel.Group {
	return { id: name, name, type: "Group", repeatability, elements };
}

function relationshipGroup(name: string, elements: DocumentModel.Element[] = []): DocumentModel.Group {
	return {
		id: name,
		name,
		type: "Group",
		repeatability: 1,
		elements,
		annotations: [
			{ name: "cdm.relationship", value: `${name}Relationship` },
			{ name: "cdm.targetDocumentModel", value: `${name}Model` }
		]
	};
}

function plainField(name: string): DocumentModel.Field {
	return { id: name, name, type: "Field", fieldType: { type: "StringType" } };
}

function fakeDocumentModel(modelRoot: DocumentModel.Group): DocumentModel {
	return {
		header: { id: "TestDocumentModel", modelType: "document", modelVersion: "1" },
		content: {
			modelInfo: {},
			modelConfig: { timeZone: "UTC" },
			documentUniquenessCriteria: [],
			modelRoot
		}
	};
}

function pathOf(...segments: [string, number][]): EntityInstancePath {
	return segments.map(([elementName, index]) => ({ elementName, index })) as EntityInstancePath;
}

describe("com.mgmtp.a12.relationshipengine-core.store.utils.cddDocRef", () => {
	describe("getDocRefByCddPath", () => {
		it("returns the t_docRef of the group directly at the path", () => {
			const documentModel = fakeDocumentModel(plainGroup("Root", [plainGroup("child")]));
			const document: GroupInstance = { child: { t_docRef: "child-ref" } };

			expect(getDocRefByCddPath(pathOf(["child", 1]), document, documentModel)).toBe("child-ref");
		});

		it("walks up through plain (non-relationship) ancestors to find a t_docRef", () => {
			const documentModel = fakeDocumentModel(plainGroup("Root", [plainGroup("mid", [plainGroup("leaf")])]));
			const document: GroupInstance = { mid: { t_docRef: "mid-ref", leaf: {} } };

			expect(getDocRefByCddPath(pathOf(["mid", 1], ["leaf", 1]), document, documentModel)).toBe("mid-ref");
		});

		it("stops at a relationship-representing group without its own t_docRef", () => {
			const documentModel = fakeDocumentModel(plainGroup("Root", [relationshipGroup("rel", [plainGroup("leaf")])]));
			const document: GroupInstance = { rel: { leaf: {} } };

			expect(getDocRefByCddPath(pathOf(["rel", 1], ["leaf", 1]), document, documentModel)).toBeUndefined();
		});

		it("returns undefined when the path is not resolvable in the document model", () => {
			const documentModel = fakeDocumentModel(plainGroup("Root"));
			const document: GroupInstance = {};

			expect(getDocRefByCddPath(pathOf(["missing", 1]), document, documentModel)).toBeUndefined();
		});

		it("resolves the root t_docRef for an empty path, else undefined", () => {
			const documentModel = fakeDocumentModel(plainGroup("Root"));
			const rootWithDocRef: GroupInstance = { t_docRef: "root-ref" };
			const rootWithoutDocRef: GroupInstance = {};

			expect(getDocRefByCddPath([], rootWithDocRef, documentModel)).toBe("root-ref");
			expect(getDocRefByCddPath([], rootWithoutDocRef, documentModel)).toBeUndefined();
		});

		it("treats a non-string t_docRef as absent and keeps walking up", () => {
			const documentModel = fakeDocumentModel(plainGroup("Root", [plainGroup("child")]));
			// intentionally invalid: non-string t_docRef to verify the type-guard rejects it at runtime
			const document = { child: { t_docRef: 123 } } as unknown as GroupInstance;

			expect(getDocRefByCddPath(pathOf(["child", 1]), document, documentModel)).toBeUndefined();
		});

		it("resolves via the parent group when the path points at a field value", () => {
			const documentModel = fakeDocumentModel(plainGroup("Root", [plainGroup("container", [plainField("someField")])]));
			const document: GroupInstance = {
				container: { t_docRef: "container-ref", someField: "value" }
			};

			expect(getDocRefByCddPath(pathOf(["container", 1], ["someField", 1]), document, documentModel)).toBe(
				"container-ref"
			);
		});

		it("getNearestDocRef returns the reduced path on an ancestor hit", () => {
			const documentModel = fakeDocumentModel(plainGroup("Root", [plainGroup("mid", [plainGroup("leaf")])]));
			const document: GroupInstance = { mid: { t_docRef: "mid-ref", leaf: {} } };

			expect(getNearestDocRef(pathOf(["mid", 1], ["leaf", 1]), document, documentModel)).toEqual([
				pathOf(["mid", 1]),
				"mid-ref"
			]);
		});

		it("resolves distinct docRefs per repeat row", () => {
			const documentModel = fakeDocumentModel(plainGroup("Root", [plainGroup("rows", [], 5)]));
			const document: GroupInstance = {
				rows: [{ t_docRef: "row-0" }, { t_docRef: "row-1" }]
			};

			expect(getDocRefByCddPath(pathOf(["rows", 1]), document, documentModel)).toBe("row-0");
			expect(getDocRefByCddPath(pathOf(["rows", 2]), document, documentModel)).toBe("row-1");
		});
	});
});
