// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { vi, test, expect, describe, afterEach } from "vitest";

import type { ModelGraph, Relationship, RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel, IGeneratedCodeAccessor } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { RelationshipEngineEvents } from "../../../models/index.js";
import { RelationshipEngineActions } from "../actions.js";
import { DocumentGraphSelectors } from "../selectors/documentGraph.js";
import { LinkSelectors } from "../selectors/link.js";
import { ModelSelectors } from "../selectors/model.js";
import { ThumbnailSelectors } from "../selectors/thumbnail.js";

import { onLinkDocumentEditRequestedMiddleware } from "./onLinkDocumentEditRequested.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_NAME = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";
const SOURCE_DOC_REF = "src-1";
const TARGET_DOC_REF = "tgt-1";
const NESTED_INSTANCE_ID = "NestedUiModel__TableListEditModal";
const LINK_ID_RESOLVED_BY_ID = "link-by-id";
const LINK_ID_RESOLVED_BY_PARTICIPANTS = "link-by-participants";

function buildRelationshipModel(duplicatesAllowed: boolean): RelationshipModel {
	return {
		header: { id: RELATIONSHIP_NAME, modelType: "relationship", modelVersion: "1" },
		content: { duplicatesAllowed, entityCharacteristics: [] }
	};
}

function makeLinkRef(id: string): Relationship.LinkRef {
	return {
		id,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_NAME,
			entities: [
				{ role: SOURCE_ROLE, docRef: SOURCE_DOC_REF },
				{ role: TARGET_ROLE, docRef: TARGET_DOC_REF }
			]
		}
	};
}

function selectedItemsHolder(instanceId: string) {
	return {
		descriptor: { type: "selected", feature: "relationship", instanceId },
		slices: {
			id: instanceId,
			sourceEntity: { docRef: SOURCE_DOC_REF, role: SOURCE_ROLE },
			formModelPath: null,
			uiConfiguration: { relationshipName: RELATIONSHIP_NAME, targetRole: TARGET_ROLE, component: {} }
		}
	};
}

function stateWithNestedDataHolder(relationshipModels: RelationshipModel[]): object {
	const modelGraph: ModelGraph = { documentModels: [], composeDocumentModels: [], relationshipModels };

	return {
		activities: {
			[ACTIVITY_ID]: { id: ACTIVITY_ID, dataHolders: [selectedItemsHolder(NESTED_INSTANCE_ID)] }
		},
		models: { applicationModel: {}, modelGraph, models: {} }
	};
}

function editLinkDocumentAction(instanceId: string) {
	return RelationshipEngineActions.Events.onDraftingRowClicked({
		activityId: ACTIVITY_ID,
		documentId: TARGET_DOC_REF,
		linkId: "requested-link-id",
		dataHolderDescriptor: { type: "selected", feature: "relationship", instanceId },
		customEvent: RelationshipEngineEvents.EDIT_LINK_DOCUMENT
	});
}

function dispatchThroughMiddleware(state: object, instanceId: string) {
	const dispatch = vi.fn();
	const next = vi.fn((a: unknown) => a);
	const store = { getState: () => state, dispatch };

	onLinkDocumentEditRequestedMiddleware(store as never)(next)(editLinkDocumentAction(instanceId));

	return { dispatch };
}

function fakeLinkFormModel(): ModelSelectors.LinkFormModel {
	return {
		formModel: { header: { id: "FormModel" } } as FormModel,
		documentModel: { header: { id: "DocModel" } } as DocumentModel,
		validatorProvider: {} as IGeneratedCodeAccessor
	};
}

function stubLinkResolutionCollaborators() {
	vi.spyOn(ModelSelectors, "linkFormModel").mockReturnValue(() => fakeLinkFormModel());
	vi.spyOn(LinkSelectors, "link").mockReturnValue(() => [makeLinkRef(LINK_ID_RESOLVED_BY_ID), { v: 1 }]);
	vi.spyOn(LinkSelectors, "linkByParticipants").mockReturnValue(() => [
		makeLinkRef(LINK_ID_RESOLVED_BY_PARTICIPANTS),
		{ v: 1 }
	]);
	vi.spyOn(DocumentGraphSelectors, "documentGraph").mockReturnValue(() => undefined);
	vi.spyOn(ThumbnailSelectors, "thumbnails").mockReturnValue(() => undefined);
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("com.mgmtp.a12.relationshipengine-core.store.middlewares.onLinkDocumentEditRequested", () => {
	test("resolves the link by id when the relationship allows duplicates", () => {
		stubLinkResolutionCollaborators();
		const state = stateWithNestedDataHolder([buildRelationshipModel(true)]);

		const { dispatch } = dispatchThroughMiddleware(state, NESTED_INSTANCE_ID);

		expect(dispatch).toHaveBeenCalledWith(
			expect.objectContaining({
				payload: expect.objectContaining({
					activity: expect.objectContaining({
						descriptor: expect.objectContaining({ selectedLinkId: LINK_ID_RESOLVED_BY_ID })
					})
				})
			})
		);
	});

	test("resolves the link by participants when the relationship disallows duplicates", () => {
		stubLinkResolutionCollaborators();
		const state = stateWithNestedDataHolder([buildRelationshipModel(false)]);

		const { dispatch } = dispatchThroughMiddleware(state, NESTED_INSTANCE_ID);

		expect(dispatch).toHaveBeenCalledWith(
			expect.objectContaining({
				payload: expect.objectContaining({
					activity: expect.objectContaining({
						descriptor: expect.objectContaining({ selectedLinkId: LINK_ID_RESOLVED_BY_PARTICIPANTS })
					})
				})
			})
		);
	});
});
