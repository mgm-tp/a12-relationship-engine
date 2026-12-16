// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/** A12RE-360: a DualPaneSelection whose `models[]` lists the link form before the selected-items overview. */

import { vi } from "vitest";

import type { GenericModel } from "@com.mgmtp.a12.migrationtool/migrationtool-core/types";

import {
	FORM_MODEL_VERSION,
	DOCUMENT_MODEL_VERSION,
	OVERVIEW_MODEL_VERSION,
	RELATIONSHIP_MODEL_VERSION
} from "../../src/internal/steps/RuM/extraction/constants.js";
import { extractionTransform } from "../../src/internal/steps/RuM/extraction/index.js";
import type { OverviewModel } from "../../src/models/overview-model.js";
import { createFixtureContext } from "../internal/test-support/fixture-context-factory.js";

import { isRecord } from "./fixture-utils.js";
import { requireModel, toFixtureModel, type FixtureModel } from "./location-dualpane-fixture.js";

const FORM_ID = "CollectionOffer_FM";
const HOST_DOCUMENT_ID = "CollectionOffer-document";

export interface RelationshipBindingSpec {
	readonly relationshipId: string;
	readonly targetRole: string;
	readonly bindingName: string;
	readonly elementId: string;
	readonly targetDocumentId: string;
	readonly targetFieldId: string;
	readonly targetFieldName: string;
	readonly linkFormId: string;
	readonly linkDocumentId: string;
	readonly linkFieldId: string;
	readonly linkFieldName: string;
	readonly availableOverviewId: string;
	readonly selectedOverviewId: string;
	readonly generatedDocumentId: string;
	readonly selectedPaneLabelText: string;
}

export const PRODUCT_BINDING: RelationshipBindingSpec = {
	relationshipId: "CollectionProduct",
	targetRole: "product",
	bindingName: "ProductBinding",
	elementId: "section-product",
	targetDocumentId: "Product-document",
	targetFieldId: "F1",
	targetFieldName: "ProductName",
	linkFormId: "Product_LinkFields_FM",
	linkDocumentId: "CollectionProduct_LinkFields_DM",
	linkFieldId: "field_link1",
	linkFieldName: "Quantity",
	availableOverviewId: "Product_AvailableItems_OM",
	selectedOverviewId: "CollectionProduct_Product_SelectedItems_DualPane_OM",
	generatedDocumentId: "CollectionProduct_Product____generated",
	selectedPaneLabelText: "Products included in Offer"
};

export const CUSTOMER_BINDING: RelationshipBindingSpec = {
	relationshipId: "CustomerOffer",
	targetRole: "customer",
	bindingName: "CustomerBinding",
	elementId: "section-customer",
	targetDocumentId: "Customer-document",
	targetFieldId: "F2",
	targetFieldName: "CustomerName",
	linkFormId: "Customer_LinkFields_FM",
	linkDocumentId: "CustomerOffer_LinkFields_DM",
	linkFieldId: "field_link2",
	linkFieldName: "Role",
	availableOverviewId: "Customer_AvailableItems_OM",
	selectedOverviewId: "CustomerOffer_Customer_SelectedItems_DualPane_OM",
	generatedDocumentId: "CustomerOffer_Customer____generated",
	selectedPaneLabelText: "Customers included in Offer"
};

const BINDING_SPECS = [PRODUCT_BINDING, CUSTOMER_BINDING] as const;

export interface DualPaneLinkFormFirstResult {
	readonly findSurvivingById: (id: string) => FixtureModel | undefined;
	readonly rumModelFor: (spec: RelationshipBindingSpec) => FixtureModel;
}

/** Runs the two-bindings-in-one-form fixture through extraction. */
export function runDualPaneLinkFormFirstExtraction(): DualPaneLinkFormFirstResult {
	const workspaceModels = createWorkspaceModels().map(toFixtureModel);
	const harness = createFixtureContext({ models: workspaceModels, config: { keepModels: false } });
	const updatedForm = toFixtureModel(
		extractionTransform(createForm(), { log: vi.fn(), info: vi.fn(), error: vi.fn() }, harness.context)
	);
	const addedModels = harness.getAddedModels().map(toFixtureModel);
	const survivingModels = mergeSurvivingModels(workspaceModels, addedModels, updatedForm, harness.getDeletedIds());

	return {
		findSurvivingById: (id) => survivingModels.find((model) => model.header.id === id),
		rumModelFor: (spec) =>
			requireModel(
				addedModels.find(
					(model) =>
						model.header.modelType === "relationship-ui" &&
						isRecord(model.content) &&
						model.content.relationshipName === spec.relationshipId
				),
				`${spec.relationshipId} relationship-ui`
			)
	};
}

function createWorkspaceModels(): readonly GenericModel[] {
	return [
		createForm(),
		createHostDocument(),
		...BINDING_SPECS.flatMap((spec) => [
			createRelationshipModel(spec),
			createAvailableOverview(spec),
			createSelectedOverview(spec),
			createLinkForm(spec),
			createTargetDocument(spec),
			createLinkDocument(spec),
			createGeneratedSelectedDocument(spec)
		])
	];
}

function createForm(): GenericModel {
	return {
		header: {
			id: FORM_ID,
			modelType: "form",
			modelVersion: FORM_MODEL_VERSION,
			modelReferences: [
				{ alias: "DM", modelType: "document", purpose: "data binding", reference: HOST_DOCUMENT_ID },
				...BINDING_SPECS.flatMap((spec) => [
					{
						alias: spec.availableOverviewId,
						modelType: "overview",
						purpose: "bindingReference",
						reference: spec.availableOverviewId
					},
					{
						alias: spec.selectedOverviewId,
						modelType: "overview",
						purpose: "bindingReference",
						reference: spec.selectedOverviewId
					},
					{ alias: spec.linkFormId, modelType: "form", purpose: "bindingReference", reference: spec.linkFormId }
				])
			],
			annotations: [
				{ name: "bindingConfiguration", value: JSON.stringify(BINDING_SPECS.map(createBindingConfiguration)) }
			]
		},
		content: {
			screens: [{ id: "screen1", name: "Screen1", screenElements: BINDING_SPECS.map(createRelationshipElement) }],
			fieldConfiguration: {},
			groupConfiguration: {},
			defaults: {}
		}
	} as GenericModel;
}

function createBindingConfiguration(spec: RelationshipBindingSpec): Record<string, unknown> {
	return {
		type: "relationship",
		details: {
			name: spec.bindingName,
			metaInformation: { version: "1.0.0" },
			relationshipName: spec.relationshipId,
			targetRole: spec.targetRole,
			components: [
				{
					id: "-1",
					name: "DualPaneSelection",
					// Ticket's exact shape: the link FORM entry comes before the selected-items overview.
					models: [
						{ name: spec.linkFormId, use: "link" },
						{ name: spec.availableOverviewId, use: "candidate" },
						{ name: spec.selectedOverviewId, use: "link" }
					],
					props: {
						height: 300,
						availableItemsTable: { label: [{ locale: "en", text: `Available ${spec.targetRole}s` }] },
						selectedItemsTable: { label: [{ locale: "en", text: spec.selectedPaneLabelText }] }
					}
				}
			]
		},
		elementId: spec.elementId
	};
}

function createRelationshipElement(spec: RelationshipBindingSpec): Record<string, unknown> {
	return {
		type: "CustomScreenElement",
		id: spec.elementId,
		name: `${spec.relationshipId}Relationship`,
		annotations: [{ name: "relationship" }]
	};
}

function createRelationshipModel(spec: RelationshipBindingSpec): GenericModel {
	return {
		header: {
			id: spec.relationshipId,
			modelType: "relationship",
			modelVersion: RELATIONSHIP_MODEL_VERSION,
			modelReferences: [
				{ purpose: "Document model", modelType: "document", alias: spec.targetRole, reference: spec.targetDocumentId },
				{ purpose: "Document model", modelType: "document", alias: "host", reference: HOST_DOCUMENT_ID },
				{ purpose: "Link Document model", modelType: "document", alias: "Link Model", reference: spec.linkDocumentId }
			]
		},
		content: {
			duplicatesAllowed: false,
			linkDocumentModel: spec.linkDocumentId,
			entityCharacteristics: [
				{
					role: spec.targetRole,
					documentModel: spec.targetDocumentId,
					ordered: false,
					linkConstraints: { multiplicity: { unbounded: true } }
				},
				{
					role: "host",
					documentModel: HOST_DOCUMENT_ID,
					ordered: true,
					linkConstraints: { multiplicity: { unbounded: true } }
				}
			]
		}
	} as GenericModel;
}

function createAvailableOverview(spec: RelationshipBindingSpec): GenericModel {
	return overviewModel(spec.availableOverviewId, spec.targetDocumentId, [spec.targetFieldId]);
}

function createSelectedOverview(spec: RelationshipBindingSpec): GenericModel {
	return overviewModel(spec.selectedOverviewId, spec.generatedDocumentId, [
		`I4_${spec.targetFieldId}`,
		`I5_${spec.linkFieldId}`
	]);
}

function overviewModel(id: string, documentReference: string, elementRefs: readonly string[]): OverviewModel {
	return {
		header: {
			id,
			modelType: "overview",
			modelVersion: OVERVIEW_MODEL_VERSION,
			modelReferences: [
				{ purpose: "document-model-for-overview", modelType: "document", alias: "DM", reference: documentReference }
			]
		},
		content: {
			configuration: { enableFilter: true },
			columns: elementRefs.map((elementRef, index) => ({
				id: `column-${index}`,
				elementRef,
				sortable: false,
				width: 1
			})),
			rowActionGroup: {}
		}
	};
}

function createLinkForm(spec: RelationshipBindingSpec): GenericModel {
	return {
		header: {
			id: spec.linkFormId,
			modelType: "form",
			modelVersion: FORM_MODEL_VERSION,
			modelReferences: [{ alias: "DM", modelType: "document", purpose: "data binding", reference: spec.linkDocumentId }]
		},
		content: {
			screens: [{ id: "screen1", name: "Screen1", screenElements: [] }],
			fieldConfiguration: {},
			groupConfiguration: {},
			defaults: {}
		}
	} as GenericModel;
}

function createHostDocument(): GenericModel {
	return documentModel(HOST_DOCUMENT_ID, [
		{ type: "Field", id: "F0", name: "OfferName", Field: { fieldType: { type: "StringType" } } }
	]);
}

function createTargetDocument(spec: RelationshipBindingSpec): GenericModel {
	return documentModel(spec.targetDocumentId, [
		{ type: "Field", id: spec.targetFieldId, name: spec.targetFieldName, Field: { fieldType: { type: "StringType" } } }
	]);
}

function createLinkDocument(spec: RelationshipBindingSpec): GenericModel {
	return documentModel(spec.linkDocumentId, [
		{ type: "Field", id: spec.linkFieldId, name: spec.linkFieldName, Field: { fieldType: { type: "StringType" } } }
	]);
}

function createGeneratedSelectedDocument(spec: RelationshipBindingSpec): GenericModel {
	return {
		header: {
			id: spec.generatedDocumentId,
			modelType: "document",
			modelVersion: DOCUMENT_MODEL_VERSION,
			modelReferences: [
				{ alias: spec.targetDocumentId, modelType: "document", purpose: "include", reference: spec.targetDocumentId },
				{ alias: spec.linkDocumentId, modelType: "document", purpose: "include", reference: spec.linkDocumentId }
			]
		},
		content: {
			modelRoot: {
				rootGroups: [
					includedGroup("G1", "target", "I4", "target", spec.targetDocumentId),
					includedGroup("G2", "link", "I5", "link", spec.linkDocumentId)
				]
			}
		}
	} as GenericModel;
}

function documentModel(id: string, elements: readonly unknown[]): GenericModel {
	return {
		header: { id, modelType: "document", modelVersion: DOCUMENT_MODEL_VERSION },
		content: {
			modelRoot: {
				rootGroups: [{ type: "Group", id: `${id}-group`, name: id, Group: { repeatability: 1, elements } }]
			}
		}
	} as GenericModel;
}

function includedGroup(
	groupId: string,
	groupName: string,
	includeId: string,
	includeName: string,
	reference: string
): unknown {
	return {
		type: "Group",
		id: groupId,
		name: groupName,
		Group: {
			repeatability: 1,
			elements: [
				{ type: "Group", id: includeId, name: includeName, Group: { repeatability: 1, includeConfig: { reference } } }
			]
		}
	};
}

function mergeSurvivingModels(
	workspaceModels: readonly FixtureModel[],
	addedModels: readonly FixtureModel[],
	updatedForm: FixtureModel,
	deletedIds: readonly string[]
): readonly FixtureModel[] {
	const deletedIdSet = new Set(deletedIds);
	const byId = new Map<string, FixtureModel>();

	for (const model of [...workspaceModels, ...addedModels, updatedForm]) {
		if (!deletedIdSet.has(model.header.id)) {
			byId.set(model.header.id, model);
		}
	}

	return [...byId.values()];
}
