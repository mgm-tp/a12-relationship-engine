// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { runSaga } from "redux-saga";
import { vi, test, expect, describe, afterEach } from "vitest";

import type { Activity, DataProvider } from "@com.mgmtp.a12.client/client-core";
import { NEW_INSTANCE_IDENTIFIER, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { ChangelogSelectors, DocumentGraph } from "../../../../store/index.js";

import { loadDocumentGraph } from "./document.js";

const ACTIVITY_ID = "test-activity";
const DOC_REF = NEW_INSTANCE_IDENTIFIER;
const FORM_MODEL_NAME = "MyForm";
const CDM_NAME = "MyCdmModel";
const FIELD_NAME = "myField";
const INITIAL_VALUE = "hello";
const ENTITY_DOCUMENT_MODEL_NAME = "LegalEntity-document";
const ENTITY_FORM_MODEL_NAME = "LegalEntityForm";
const ENTITY_FIELD_NAME = "registerNumber";
const ENTITY_INITIAL_VALUE = "12345";
const PARENT_THUMBNAILS = { "attachment-1": "https://example.test/attachment-1" };

const EMPTY_PARENT_DOCUMENT_GRAPH: DocumentGraph = {
	documents: { byDocRef: {} },
	links: { byId: {}, linkIdsByDocId: {} },
	changelogIndex: 0
};

function fakeDocumentAndValidationModel(
	modelId: string,
	field: { name: string }
): DocumentModel & { generatedCodeAccessor: object } {
	return {
		header: { id: modelId, modelType: "document", modelVersion: "1" },
		content: {
			modelInfo: {},
			modelConfig: { timeZone: "UTC" },
			documentUniquenessCriteria: [],
			modelRoot: {
				id: "__root__",
				name: "__root__",
				type: "Group",
				repeatability: 1,
				elements: [{ id: field.name, name: field.name, type: "Field", fieldType: { type: "StringType" } }]
			} as DocumentModel.Group
		},
		generatedCodeAccessor: {}
	};
}

function fakeCdmModel(): DocumentModel & { generatedCodeAccessor: object } {
	return fakeDocumentAndValidationModel(CDM_NAME, { name: FIELD_NAME });
}

function fakeFormModel(
	name: string = FORM_MODEL_NAME,
	documentModelName: string = CDM_NAME,
	field: { name: string; initialValue: string } = { name: FIELD_NAME, initialValue: INITIAL_VALUE }
): FormModel {
	return {
		header: {
			id: name,
			modelType: "form",
			modelVersion: "1",
			modelReferences: [{ modelType: "document", reference: documentModelName }]
		},
		content: {
			subHeaderBox: { id: "subHeaderBox" },
			footerBox: { id: "footerBox" },
			screens: [],
			fieldConfiguration: {
				fieldMap: {
					[field.name]: {
						elementRef: field.name,
						elementPath: [{ elementName: field.name }],
						initialValueTyped: field.initialValue
					}
				}
			},
			groupConfiguration: { groupMap: {} },
			defaults: {},
			dependentScreenElements: {},
			openNewDocumentPreProcessing: "NONE"
		}
	};
}

function buildState(): object {
	return {
		activities: {
			[ACTIVITY_ID]: { descriptor: { instance: DOC_REF, model: CDM_NAME }, dataHolders: [] }
		},
		models: {
			applicationModel: {},
			modelGraph: { documentModels: [] },
			models: { [FORM_MODEL_NAME]: fakeFormModel(), [CDM_NAME]: fakeCdmModel() }
		}
	};
}

function buildDraftingEntityState(): object {
	return {
		activities: {
			[ACTIVITY_ID]: { descriptor: { instance: DOC_REF, model: ENTITY_DOCUMENT_MODEL_NAME }, dataHolders: [] }
		},
		models: {
			applicationModel: {},
			modelGraph: { documentModels: [] },
			models: {
				[FORM_MODEL_NAME]: fakeFormModel(),
				[CDM_NAME]: fakeCdmModel(),
				[ENTITY_FORM_MODEL_NAME]: fakeFormModel(ENTITY_FORM_MODEL_NAME, ENTITY_DOCUMENT_MODEL_NAME, {
					name: ENTITY_FIELD_NAME,
					initialValue: ENTITY_INITIAL_VALUE
				}),
				[ENTITY_DOCUMENT_MODEL_NAME]: fakeDocumentAndValidationModel(ENTITY_DOCUMENT_MODEL_NAME, {
					name: ENTITY_FIELD_NAME
				})
			}
		}
	};
}

function loadedDocument(entry: DocumentGraph.Document | undefined): object {
	return entry?.loadingState === "loaded" ? entry.document : {};
}

function mockParentContext(thumbnails: Record<string, string> | undefined): void {
	vi.spyOn(ChangelogSelectors, "parentActivityContext").mockReturnValue(() => ({
		changelog: { changes: [], checkpoints: [] },
		rootDocRef: "RootModel/1",
		documentGraph: EMPTY_PARENT_DOCUMENT_GRAPH,
		thumbnails
	}));
}

function run(state: object) {
	const defaultDataHolder = {
		descriptor: { instance: DOC_REF, model: CDM_NAME }
	} as unknown as Activity.DataHolder;
	const params = {
		activityId: ACTIVITY_ID,
		operation: "load",
		dataHolders: []
	} as unknown as DataProvider.ProvideDataConfig;

	return runSaga(
		{ getState: () => state, dispatch: () => undefined },
		loadDocumentGraph,
		params,
		defaultDataHolder
	).toPromise();
}

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.load.document — CDM drafting branch", () => {
	afterEach(() => vi.restoreAllMocks());

	test("a root-level initialValue lands on the docRef graph node and survives the CDD projection", async () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME }
		]);

		const result = await run(buildState());
		const documentGraphUpdate = result.updates[1];
		const graph = documentGraphUpdate.data as DocumentGraph;
		const defaultDataHolderUpdate = result.updates[0];
		const cdd = defaultDataHolderUpdate.data as { document: Record<string, unknown> };

		expect(loadedDocument(graph.documents.byDocRef[DOC_REF])).toMatchObject({ [FIELD_NAME]: INITIAL_VALUE });
		expect(loadedDocument(graph.documents.byDocRef[DocumentGraph.ROOT_DOC_REF])).toStrictEqual({});
		expect(cdd.document).toMatchObject({ [FIELD_NAME]: INITIAL_VALUE });
	});

	test("resolves the drafting entity's own form/document model, not the CDM wrapper's, when both are form descriptors in scene", async () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME, documentModel: CDM_NAME },
			{ modelType: "form", name: ENTITY_FORM_MODEL_NAME, documentModel: ENTITY_DOCUMENT_MODEL_NAME }
		]);

		const result = await run(buildDraftingEntityState());
		const documentGraphUpdate = result.updates[1];
		const graph = documentGraphUpdate.data as DocumentGraph;
		const entityNode = graph.documents.byDocRef[DOC_REF];

		expect(entityNode?.loadingState === "loaded" && entityNode.documentModelName).toBe(ENTITY_DOCUMENT_MODEL_NAME);
		expect(loadedDocument(entityNode)).toMatchObject({ [ENTITY_FIELD_NAME]: ENTITY_INITIAL_VALUE });
		expect(loadedDocument(entityNode)).not.toHaveProperty(FIELD_NAME);
	});

	test("degrades to {} without throwing when the resolved form model targets a different document model than the drafting node", async () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: ENTITY_FORM_MODEL_NAME, documentModel: ENTITY_DOCUMENT_MODEL_NAME }
		]);

		const state = buildDraftingEntityState() as { activities: Record<string, unknown> };

		state.activities[ACTIVITY_ID] = {
			descriptor: { instance: DOC_REF, model: CDM_NAME },
			dataHolders: []
		};

		const result = await run(state);
		const graph = result.updates[1].data as DocumentGraph;

		expect(loadedDocument(graph.documents.byDocRef[DOC_REF])).toStrictEqual({});
	});
});

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.load.document — CDM seeded branch", () => {
	afterEach(() => vi.restoreAllMocks());

	test("carries the parent's resolved thumbnails into the seeded load result", async () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME }
		]);
		mockParentContext(PARENT_THUMBNAILS);

		const result = await run(buildState());

		expect(result.thumbnails).toEqual(PARENT_THUMBNAILS);
	});

	test("falls back to {} when the parent has no resolved thumbnails", async () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME }
		]);
		mockParentContext(undefined);

		const result = await run(buildState());

		expect(result.thumbnails).toStrictEqual({});
	});
});
