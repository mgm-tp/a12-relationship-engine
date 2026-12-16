// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: DocumentSelectors.docRef — self-referencing (CategoryCategory-shaped) participant-distinctness
// defect in findMatchingLinks/extractTargetDocRef (docRef.ts), parent-direction lookups.
// Non-self-referencing coverage lives in docRef.boundaries.test.ts; the opposite (child) direction
// of this same relationship lives in docRef.selfReferencing.childDirection.test.ts.

import { test, expect, describe } from "vitest";

import type { RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import type { EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { DocumentGraph } from "../../state.js";

import { docRef } from "./index.js";

const ACTIVITY_ID = "test-activity";
const DOC_MODEL_NAME = "CategoryModel";
const FORM_MODEL_NAME = "CategoryFormModel";
const REL_NAME = "CategoryCategory";
const PARENT_ROLE = "ParentCategory";
const CHILD_ROLE = "ChildCategory";
const ROOT_DOC_REF = DocumentGraph.ROOT_DOC_REF;
const CHILD_DOC_REF = "child-doc-1";
const TRUE_PARENT_DOC_REF = "true-parent-doc-1";

const NON_SELF_REL_NAME = "AddressRel";
const NON_SELF_SOURCE_ROLE = "sourceRole";
const NON_SELF_TARGET_ROLE = "targetRole";
const NON_SELF_TARGET_DOC_MODEL_NAME = "TargetDocModel";
const NON_SELF_TARGET_DOC_REF = "non-self-target-doc-1";

function path(...segments: [string, number][]): EntityInstancePath {
	return segments.map(([elementName, index]) => ({ elementName, index }));
}

function element(name: string, overrides: Partial<DocumentModel.Group> = {}): DocumentModel.Group {
	return { id: name, name, type: "Group", repeatability: 1, elements: [], ...overrides } as DocumentModel.Group;
}

function field(name: string, overrides: Partial<DocumentModel.Field> = {}): DocumentModel.Field {
	return { id: name, name, type: "Field", fieldType: { type: "StringType" }, ...overrides } as DocumentModel.Field;
}

const targetGroup = element("target", { elements: [field("name")] });
const parentRelGroup = element(REL_NAME, {
	elements: [targetGroup],
	annotations: [
		{ name: "cdm.relationship", value: REL_NAME },
		{ name: "cdm.targetDocumentModel", value: DOC_MODEL_NAME },
		{ name: "cdm.sourceRole", value: CHILD_ROLE },
		{ name: "cdm.targetRole", value: PARENT_ROLE }
	]
});
const nonSelfTargetGroup = element("nonSelfTarget", { elements: [field("street")] });
const nonSelfRelGroup = element(NON_SELF_REL_NAME, {
	elements: [nonSelfTargetGroup],
	annotations: [
		{ name: "cdm.relationship", value: NON_SELF_REL_NAME },
		{ name: "cdm.targetDocumentModel", value: NON_SELF_TARGET_DOC_MODEL_NAME },
		{ name: "cdm.sourceRole", value: NON_SELF_SOURCE_ROLE },
		{ name: "cdm.targetRole", value: NON_SELF_TARGET_ROLE }
	]
});
const rootGroup = element("RootGroup", { elements: [parentRelGroup, nonSelfRelGroup] });
const modelRoot = element("__root__", { elements: [rootGroup] });

const categoryParentRelationshipModel: RelationshipModel = {
	header: { id: REL_NAME, modelType: "relationship", modelVersion: "1.0" },
	content: { linkDocumentModel: "", duplicatesAllowed: false, entityCharacteristics: [] }
};
const addressRelationshipModel: RelationshipModel = {
	header: { id: NON_SELF_REL_NAME, modelType: "relationship", modelVersion: "1.0" },
	content: { linkDocumentModel: "", duplicatesAllowed: false, entityCharacteristics: [] }
};
const scene = {
	name: "scene",
	matchConditions: [],
	sceneChange: { onEnter: [{ type: "VIEW_ADD", models: [{ name: FORM_MODEL_NAME, modelType: "form" }] }] }
};
const applicationModelWithScene = {
	content: { modules: [{ name: "mod", flows: [{ name: "flow", scenes: [scene] }] }] }
};
const formModelWithDocRef = {
	header: {
		id: FORM_MODEL_NAME,
		modelType: "form",
		modelReferences: [{ modelType: "document", reference: DOC_MODEL_NAME }]
	},
	content: {
		subHeaderBox: undefined,
		footerBox: undefined,
		screens: [],
		fieldConfiguration: {},
		groupConfiguration: {},
		defaults: {}
	}
};
const rootDocumentModelWithGeneratedCode = {
	header: { id: DOC_MODEL_NAME, modelType: "document" },
	content: { modelRoot, modelInfo: {}, modelConfig: { timeZone: "UTC" }, documentUniquenessCriteria: [] },
	generatedCodeAccessor: {}
};

function documentGraphWithLinks(...links: DocumentGraph.Link[]): DocumentGraph {
	return {
		documents: {
			byDocRef: {
				[ROOT_DOC_REF]: {
					docRef: ROOT_DOC_REF,
					document: {},
					documentModelName: DOC_MODEL_NAME,
					loadingState: "loaded"
				}
			}
		},
		links: {
			byId: Object.fromEntries(links.map((link) => [link.linkRef.id, link])),
			linkIdsByDocId: { [ROOT_DOC_REF]: links.map((link) => link.linkRef.id) }
		},
		changelogIndex: 0
	};
}

function selfReferencingLink(linkId: string, entities: { role: string; docRef: string }[]): DocumentGraph.Link {
	return {
		linkRef: { id: linkId, linkDescriptor: { relationshipModel: REL_NAME, entities } },
		linkDocRef: null
	};
}

const ROOT_IS_PARENT_OF_CHILD = selfReferencingLink("link-root-parent-of-child", [
	{ role: PARENT_ROLE, docRef: ROOT_DOC_REF },
	{ role: CHILD_ROLE, docRef: CHILD_DOC_REF }
]);
const TRUE_PARENT_IS_PARENT_OF_ROOT = selfReferencingLink("link-true-parent-of-root", [
	{ role: PARENT_ROLE, docRef: TRUE_PARENT_DOC_REF },
	{ role: CHILD_ROLE, docRef: ROOT_DOC_REF }
]);

function stateWith(documentGraph: DocumentGraph): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				descriptor: { type: "selected", feature: "relationship", instance: ROOT_DOC_REF },
				dataHolders: [{ descriptor: { type: "document_graph", feature: "relationship" }, data: documentGraph }]
			}
		},
		models: {
			applicationModel: applicationModelWithScene,
			modelGraph: {
				documentModels: [],
				composeDocumentModels: [],
				relationshipModels: [categoryParentRelationshipModel, addressRelationshipModel]
			},
			models: { [FORM_MODEL_NAME]: formModelWithDocRef, [DOC_MODEL_NAME]: rootDocumentModelWithGeneratedCode }
		}
	};
}

const PARENT_LOOKUP_PATH = path(["RootGroup", 1], [REL_NAME, 1], ["target", 1], ["name", 1]);

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.document.docRef.selfReferencing", () => {
	test("does not treat the source's own entity as satisfying the target role (a)", () => {
		const result = docRef(ACTIVITY_ID, PARENT_LOOKUP_PATH)(stateWith(documentGraphWithLinks(ROOT_IS_PARENT_OF_CHILD)));

		expect(result).toBeUndefined();
	});

	test("resolves the genuine opposite-direction link to the real parent (b, d)", () => {
		const result = docRef(
			ACTIVITY_ID,
			PARENT_LOOKUP_PATH
		)(stateWith(documentGraphWithLinks(ROOT_IS_PARENT_OF_CHILD, TRUE_PARENT_IS_PARENT_OF_ROOT)));

		expect(result).toEqual({
			docRef: TRUE_PARENT_DOC_REF,
			documentModelName: DOC_MODEL_NAME,
			targetInstancePath: "/target[1]/name[1]"
		});
	});

	test("never resolves the target to the source's own docRef (d)", () => {
		const result = docRef(
			ACTIVITY_ID,
			PARENT_LOOKUP_PATH
		)(stateWith(documentGraphWithLinks(TRUE_PARENT_IS_PARENT_OF_ROOT)));

		expect(result?.docRef).toBe(TRUE_PARENT_DOC_REF);
		expect(result?.docRef).not.toBe(ROOT_DOC_REF);
	});

	test("a non-self-referencing relationship resolves exactly as before (c)", () => {
		const nonSelfLink: DocumentGraph.Link = {
			linkRef: {
				id: "link-non-self",
				linkDescriptor: {
					relationshipModel: NON_SELF_REL_NAME,
					entities: [
						{ role: NON_SELF_SOURCE_ROLE, docRef: ROOT_DOC_REF },
						{ role: NON_SELF_TARGET_ROLE, docRef: NON_SELF_TARGET_DOC_REF }
					]
				}
			},
			linkDocRef: null
		};
		const entityInstancePath = path(["RootGroup", 1], [NON_SELF_REL_NAME, 1], ["nonSelfTarget", 1], ["street", 1]);

		const result = docRef(ACTIVITY_ID, entityInstancePath)(stateWith(documentGraphWithLinks(nonSelfLink)));

		expect(result).toEqual({
			docRef: NON_SELF_TARGET_DOC_REF,
			documentModelName: NON_SELF_TARGET_DOC_MODEL_NAME,
			targetInstancePath: "/nonSelfTarget[1]/street[1]"
		});
	});
});
