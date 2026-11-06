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

import type { ModelMap, Selector } from "@com.mgmtp.a12.client/client-core";
import { Activity, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { Model, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { isFormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";
import { createSelector } from "../selector.js";

import { documentModelReference } from "./base.js";
import type { RootDocumentModel } from "./types.js";

/**
 * Selects the root document model for an activity.
 * @experimental
 */
export function rootDocumentModel(activityId: string): Selector<RootDocumentModel | undefined> {
	return (state) => rootDocumentModelReselect(state, activityId);
}

const rootDocumentModelReselect = createSelector(
	[
		(state: object) => ClientModelSelectors.models()(state),
		(state: object, activityId: string) => ClientModelSelectors.modelDescriptorsByActivityId(activityId)(state)
	],
	(models, modelDescriptors): RootDocumentModel | undefined => {
		const formModelDescriptor = modelDescriptors.find(({ modelType }) => modelType === "form");

		if (!formModelDescriptor) {
			return undefined;
		}

		const formModelRaw = models[formModelDescriptor.name];

		if (!isFormModel(formModelRaw)) {
			return undefined;
		}

		const formModel = formModelRaw;

		const documentModelName = documentModelReference(formModel);

		if (!documentModelName) {
			return undefined;
		}

		const docModelRaw = models[documentModelName];

		if (!Model.isDocumentAndValidationModel(docModelRaw)) {
			return undefined;
		}

		const { generatedCodeAccessor: validatorProvider, ...documentModel } = docModelRaw;

		return { documentModel, validatorProvider };
	}
);

interface RelationshipRoleContext {
	readonly relationshipName: string;
	readonly sourceRole: string;
	readonly targetRole: string;
}

function findRelationshipRoleContext(
	state: object,
	activityId: string,
	descriptor: Activity.DataHolderDescriptor
): RelationshipRoleContext | undefined {
	const dataHolder = ActivitySelectors.activityPropById(activityId, (a) =>
		a.dataHolders
			.filter(
				(dh) =>
					RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance(dh) ||
					RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance(dh) ||
					RelationshipEngineDataHolder.DropdownSelectionDataHolder.isInstance(dh)
			)
			.find(Activity.DataHolder.hasDescriptor(descriptor))
	)(state);

	if (!dataHolder) {
		return undefined;
	}

	return {
		relationshipName: dataHolder.slices.uiConfiguration.relationshipName,
		sourceRole: dataHolder.slices.sourceEntity.role,
		targetRole: dataHolder.slices.uiConfiguration.targetRole
	};
}

interface RelationshipRoleModelInput {
	readonly context: RelationshipRoleContext;
	readonly relModel: RelationshipModel | undefined;
}

function findRelationshipRoleModelInput(
	state: object,
	activityId: string,
	descriptor: Activity.DataHolderDescriptor
): RelationshipRoleModelInput | undefined {
	const context = findRelationshipRoleContext(state, activityId, descriptor);

	if (!context) {
		return undefined;
	}

	return { context, relModel: relationshipModelReselect(state, context.relationshipName) };
}

/**
 * Selects the full document model of the source side of a relationship data holder's relationship.
 * @experimental
 */
export function sourceDocumentModel(
	activityId: string,
	descriptor: Activity.DataHolderDescriptor
): Selector<DocumentModel | undefined> {
	return (state) => sourceDocumentModelReselect(state, activityId, descriptor);
}

const sourceDocumentModelReselect = createSelector(
	[
		(state: object) => ClientModelSelectors.models()(state),
		(state: object, activityId: string, descriptor: Activity.DataHolderDescriptor) =>
			findRelationshipRoleModelInput(state, activityId, descriptor)
	],
	(models, roleModelInput): DocumentModel | undefined =>
		resolveRoleDocumentModel(models, roleModelInput?.relModel, roleModelInput?.context.sourceRole)
);

/**
 * Selects the full document model of the target side of a relationship data holder's relationship.
 * @experimental
 */
export function targetDocumentModel(
	activityId: string,
	descriptor: Activity.DataHolderDescriptor
): Selector<DocumentModel | undefined> {
	return (state) => targetDocumentModelReselect(state, activityId, descriptor);
}

const targetDocumentModelReselect = createSelector(
	[
		(state: object) => ClientModelSelectors.models()(state),
		(state: object, activityId: string, descriptor: Activity.DataHolderDescriptor) =>
			findRelationshipRoleModelInput(state, activityId, descriptor)
	],
	(models, roleModelInput): DocumentModel | undefined =>
		resolveRoleDocumentModel(models, roleModelInput?.relModel, roleModelInput?.context.targetRole)
);

function resolveRoleDocumentModel(
	models: ModelMap,
	relModel: RelationshipModel | undefined,
	role: string | undefined
): DocumentModel | undefined {
	const documentModelName = relModel?.content.entityCharacteristics.find((ec) => ec.role === role)?.documentModel;

	if (!documentModelName) {
		return undefined;
	}

	const docModelRaw = models[documentModelName];

	if (!Model.isDocumentAndValidationModel(docModelRaw)) {
		return undefined;
	}

	const { generatedCodeAccessor, ...documentModel } = docModelRaw;

	return documentModel;
}

/**
 * Resolves the source document model name for a given relationship and source role.
 *
 * Looks up the relationship model and finds the entity characteristics entry matching
 * the given source role, returning its document model name.
 * @experimental
 */
export function sourceDocumentModelName(relationshipName: string, sourceRole: string): Selector<string | undefined> {
	return (state) => sourceDocumentModelNameReselect(state, relationshipName, sourceRole);
}

const sourceDocumentModelNameReselect = createSelector(
	[
		(state: object, relationshipName: string) => relationshipModelReselect(state, relationshipName),
		(_state: object, _relationshipName: string, sourceRole: string) => sourceRole
	],
	(relModel, sourceRole): string | undefined =>
		relModel?.content.entityCharacteristics.find((ec) => ec.role === sourceRole)?.documentModel
);

/**
 * Selects a relationship model by name from the model graph.
 * @experimental
 */
export function relationshipModel(relationshipName: string): Selector<RelationshipModel | undefined> {
	return (state) => relationshipModelReselect(state, relationshipName);
}

const relationshipModelReselect = createSelector(
	[
		(state: object) => ClientModelSelectors.modelGraph()(state),
		(_state: object, relationshipName: string) => relationshipName
	],
	(graph, relationshipName): RelationshipModel | undefined =>
		graph.relationshipModels.find((rm) => rm.header.id === relationshipName)
);
