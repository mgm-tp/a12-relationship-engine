// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Model, ModelMap } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import type { Changelog } from "../../state.js";

export const ACTIVITY_ID = "child-activity";
const RELATIONSHIP_NAME = "TestRel";
const LINK_ID = "link-1";

export const PARENT_ROLE = "parent";
export const CHILD_ROLE = "child";
export const PARENT_DOC_REF = "Parent/1";
export const CHILD_DOC_REF = "Child/1";

export const SOURCE_FORM_MODEL_NAME = "SourceForm";
export const UI_MODEL_NAME = "RelationshipUiModel";
export const WIDGET_FORM_MODEL_NAME = "WidgetLinkForm";
export const UI_MODEL_FORM_MODEL_NAME = "UiModelLinkForm";
export const SCENE_FORM_MODEL_NAME = "SceneLinkForm";
export const DECLARED_DOCUMENT_MODEL = "DeclaredLinkDoc";
export const MISMATCHED_DOCUMENT_MODEL = "MismatchedLinkDoc";

const LINK_REF = {
	id: LINK_ID,
	linkDescriptor: {
		relationshipModel: RELATIONSHIP_NAME,
		entities: [
			{ role: PARENT_ROLE, docRef: PARENT_DOC_REF },
			{ role: CHILD_ROLE, docRef: CHILD_DOC_REF }
		]
	}
};

export const ENTRY: Changelog.LinkAdded = { kind: "linkAdded", linkId: LINK_ID, linkRef: LINK_REF };

const PARENT_LINK_DESCRIPTOR = {
	parentInstance: PARENT_DOC_REF,
	parentRelationshipName: RELATIONSHIP_NAME,
	parentRelationshipRole: PARENT_ROLE
};

export function fakeLinkFormModel(id: string, documentModelName: string | undefined): FormModel {
	return {
		header: {
			id,
			modelType: "form",
			modelVersion: "1",
			modelReferences: documentModelName ? [{ modelType: "document", reference: documentModelName }] : undefined
		},
		content: {
			subHeaderBox: { id: "subHeaderBox" },
			footerBox: { id: "footerBox" },
			screens: [],
			fieldConfiguration: { fieldMap: {} },
			groupConfiguration: { groupMap: {} },
			defaults: {},
			dependentScreenElements: {}
		}
	};
}

export function fakeSourceFormModel(uiModelName: string): FormModel {
	return {
		header: {
			id: SOURCE_FORM_MODEL_NAME,
			modelType: "form",
			modelVersion: "1",
			modelReferences: [{ modelType: "relationship-ui", purpose: "relationship-ui", reference: uiModelName }]
		},
		content: {
			subHeaderBox: { id: "subHeaderBox" },
			footerBox: { id: "footerBox" },
			screens: [],
			fieldConfiguration: { fieldMap: {} },
			groupConfiguration: { groupMap: {} },
			defaults: {},
			dependentScreenElements: {}
		}
	};
}

// isComponentConfiguration (relationship-ui-model-utils.ts) requires selectedItemsOverviewModel or
// selectedItemQueryModel to be set, or the fixture is silently dropped by uiModelsReselect.
const SELECTED_ITEMS_OVERVIEW_MODEL = "SomeOverviewModel";

export function fakeRelationshipUiModel(linkFormModelName: string): RelationshipUiModel {
	return {
		header: { id: UI_MODEL_NAME, modelType: "relationship-ui", modelVersion: "1" },
		content: {
			relationshipName: RELATIONSHIP_NAME,
			targetRole: CHILD_ROLE,
			component: {
				componentType: "TableList",
				selectedItemsOverviewModel: SELECTED_ITEMS_OVERVIEW_MODEL,
				linkFormModel: linkFormModelName
			}
		}
	};
}

export function fakeDocumentModel(id: string): Model.DocumentAndValidationModel {
	return {
		header: { id, modelType: "document", modelVersion: "1" },
		content: {
			modelInfo: {},
			modelConfig: { timeZone: "UTC" },
			documentUniquenessCriteria: [],
			modelRoot: { id, name: id, type: "Group", repeatability: 1, elements: [] }
		},
		generatedCodeAccessor: {
			getValidator: () => undefined,
			getCalculator: () => undefined,
			getMetaModel: () => undefined
		}
	};
}

export function stateWith(options: {
	activityDescriptor?: object;
	dataHolders?: object[];
	genericFormModelNames?: string[];
	declaredLinkDocumentModel?: string;
	models?: ModelMap;
}): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				dataHolders: options.dataHolders ?? [],
				descriptor: options.activityDescriptor ?? PARENT_LINK_DESCRIPTOR
			}
		},
		models: {
			applicationModel: {},
			modelGraph: {
				documentModels: [],
				composeDocumentModels: [],
				relationshipModels: options.declaredLinkDocumentModel
					? [
							{
								header: { id: RELATIONSHIP_NAME },
								content: { linkDocumentModel: options.declaredLinkDocumentModel }
							}
						]
					: [],
				genericModels: (options.genericFormModelNames ?? []).map((modelId) => ({ type: "form", modelId }))
			},
			models: options.models ?? {}
		}
	};
}

export function widgetConfiguredDataHolder(
	sourceRole: string,
	sourceDocRef: string,
	linkFormModelName: string
): object {
	return {
		descriptor: { type: "selected", feature: "relationship", instanceId: "instance-1" },
		slices: {
			id: "instance-1",
			uiConfiguration: { relationshipName: RELATIONSHIP_NAME, component: { linkFormModel: linkFormModelName } },
			sourceEntity: { role: sourceRole, docRef: sourceDocRef },
			formModelPath: null
		}
	};
}
