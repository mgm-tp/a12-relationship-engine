// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: DocumentSelectors.docRef — self-referencing (CategoryCategory-shaped) participant-distinctness
// defect in findMatchingLinks/extractTargetDocRef (docRef.ts), opposite (child) direction of the same
// relationship covered from the parent side in docRef.selfReferencing.test.ts. Split by facet suffix
// per core/CLAUDE.md § Testing to keep each file under the ~200-line convention.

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

function path(...segments: [string, number][]): EntityInstancePath {
	return segments.map(([elementName, index]) => ({ elementName, index }));
}

function element(name: string, overrides: Partial<DocumentModel.Group> = {}): DocumentModel.Group {
	return { id: name, name, type: "Group", repeatability: 1, elements: [], ...overrides } as DocumentModel.Group;
}

function field(name: string, overrides: Partial<DocumentModel.Field> = {}): DocumentModel.Field {
	return { id: name, name, type: "Field", fieldType: { type: "StringType" }, ...overrides } as DocumentModel.Field;
}

// Opposite direction of the same CategoryCategory relationship covered by parentRelGroup in
// docRef.selfReferencing.test.ts: a document-model group is keyed by its own element name
// (findDocumentBoundaries matches path segments by `name`), so this group needs a name distinct
// from the parent-direction one even though cdm.relationship is the same value.
const CHILD_REL_GROUP_NAME = `${REL_NAME}AsChild`;
const childTargetGroup = element("childTarget", { elements: [field("name")] });
const childRelGroup = element(CHILD_REL_GROUP_NAME, {
	elements: [childTargetGroup],
	annotations: [
		{ name: "cdm.relationship", value: REL_NAME },
		{ name: "cdm.targetDocumentModel", value: DOC_MODEL_NAME },
		{ name: "cdm.sourceRole", value: PARENT_ROLE },
		{ name: "cdm.targetRole", value: CHILD_ROLE }
	]
});
const rootGroup = element("RootGroup", { elements: [childRelGroup] });
const modelRoot = element("__root__", { elements: [rootGroup] });

const categoryRelationshipModel: RelationshipModel = {
	header: { id: REL_NAME, modelType: "relationship", modelVersion: "1.0" },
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
				relationshipModels: [categoryRelationshipModel]
			},
			models: { [FORM_MODEL_NAME]: formModelWithDocRef, [DOC_MODEL_NAME]: rootDocumentModelWithGeneratedCode }
		}
	};
}

const CHILD_LOOKUP_PATH = path(["RootGroup", 1], [CHILD_REL_GROUP_NAME, 1], ["childTarget", 1], ["name", 1]);

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.document.docRef.selfReferencing.childDirection", () => {
	test("resolves the opposite (child) direction of the same relationship to the real child", () => {
		const result = docRef(ACTIVITY_ID, CHILD_LOOKUP_PATH)(stateWith(documentGraphWithLinks(ROOT_IS_PARENT_OF_CHILD)));

		expect(result).toEqual({
			docRef: CHILD_DOC_REF,
			documentModelName: DOC_MODEL_NAME,
			targetInstancePath: "/childTarget[1]/name[1]"
		});
	});

	test("never resolves the child-direction target to the source's own docRef", () => {
		// Order matters: the self-matching link must be iterated first to expose the pre-fix bug,
		// where findMatchingLinks would misattribute it as the (wrong) first result.
		const result = docRef(
			ACTIVITY_ID,
			CHILD_LOOKUP_PATH
		)(stateWith(documentGraphWithLinks(TRUE_PARENT_IS_PARENT_OF_ROOT, ROOT_IS_PARENT_OF_CHILD)));

		expect(result?.docRef).toBe(CHILD_DOC_REF);
		expect(result?.docRef).not.toBe(ROOT_DOC_REF);
	});
});
