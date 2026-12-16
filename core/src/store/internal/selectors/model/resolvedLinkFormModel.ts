// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";
import { ParentLinkDescriptor } from "../../parentLinkDescriptor.js";
import type { Changelog } from "../../state.js";
import { createSelector } from "../selector.js";

import { formModelInScene } from "./base.js";
import { linkDocumentModelName } from "./linkDocumentModelName.js";
import { buildLinkFormModel, linkFormModel, linkFormModelByName, type LinkFormModel } from "./linkFormModel.js";
import { uiModels } from "./uiModel.js";

type ResolvedLinkForm = Pick<LinkFormModel, "formModel" | "documentModel"> & { readonly sourceRole: string };

/** @internal */
export function resolvedLinkFormModel(
	activityId: string,
	entry: Changelog.LinkAdded
): Selector<ResolvedLinkForm | undefined> {
	return (state) =>
		viaDataHolderReselect(state, activityId, entry) ??
		viaUiModelReselect(state, activityId, entry) ??
		viaSceneReselect(state, activityId, entry);
}

const viaDataHolderReselect = createSelector(
	[
		(state: object, activityId: string, entry: Changelog.LinkAdded) => linkDataHolder(state, activityId, entry),
		(state: object, activityId: string, entry: Changelog.LinkAdded) => {
			const dataHolder = linkDataHolder(state, activityId, entry);

			return dataHolder ? linkFormModel(activityId, dataHolder.descriptor)(state) : undefined;
		}
	],
	(dataHolder, linkFormBundle): ResolvedLinkForm | undefined => {
		if (!dataHolder || !RelationshipEngineDataHolder.Slices.isInstance(dataHolder.slices) || !linkFormBundle) {
			return undefined;
		}

		return {
			formModel: linkFormBundle.formModel,
			documentModel: linkFormBundle.documentModel,
			sourceRole: dataHolder.slices.sourceEntity.role
		};
	}
);

function createInferredTierReselect(
	resolveBundle: (state: object, activityId: string, entry: Changelog.LinkAdded) => LinkFormModel | undefined
) {
	return createSelector(
		[
			resolveBundle,
			(state: object, activityId: string, entry: Changelog.LinkAdded) =>
				linkDocumentModelName(entry.linkRef.linkDescriptor.relationshipModel)(state),
			(state: object, activityId: string, entry: Changelog.LinkAdded) =>
				resolveInheritedSourceRole(state, activityId, entry)
		],
		(linkFormBundle, declaredDocumentModel, sourceRole): ResolvedLinkForm | undefined => {
			if (!linkFormBundle || !isDeclaredLinkDocumentModel(linkFormBundle, declaredDocumentModel) || !sourceRole) {
				return undefined;
			}

			return { formModel: linkFormBundle.formModel, documentModel: linkFormBundle.documentModel, sourceRole };
		}
	);
}

const viaUiModelReselect = createInferredTierReselect((state, activityId, entry) =>
	linkFormModelByName(uiModelLinkFormModelName(state, activityId, entry))(state)
);

const viaSceneReselect = createInferredTierReselect((state, activityId, entry) =>
	buildLinkFormModelFromScene(state, activityId, entry.linkRef.linkDescriptor.relationshipModel)
);

function linkDataHolder(state: object, activityId: string, entry: Changelog.LinkAdded) {
	const entities = entry.linkRef.linkDescriptor.entities;
	const relationshipName = entry.linkRef.linkDescriptor.relationshipModel;

	return ActivitySelectors.activityPropById(activityId, (a) =>
		a.dataHolders
			.filter(
				(dh) =>
					RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance(dh) ||
					RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance(dh)
			)
			.find(
				(dh) =>
					RelationshipEngineDataHolder.Slices.isInstance(dh.slices) &&
					dh.slices.uiConfiguration.relationshipName === relationshipName &&
					entities.find((e) => e.docRef === dh.slices.sourceEntity.docRef)
			)
	)(state);
}

function uiModelLinkFormModelName(state: object, activityId: string, entry: Changelog.LinkAdded): string | undefined {
	const relationshipName = entry.linkRef.linkDescriptor.relationshipModel;
	const uiModel = uiModels(activityId)(state).find((m) => m.content.relationshipName === relationshipName);

	return uiModel?.content.component.linkFormModel;
}

function isDeclaredLinkDocumentModel(
	linkFormBundle: LinkFormModel,
	declaredDocumentModel: string | undefined
): boolean {
	return linkFormBundle.documentModel.header.id === declaredDocumentModel;
}

function buildLinkFormModelFromScene(
	state: object,
	activityId: string,
	relationshipName: string
): LinkFormModel | undefined {
	const documentModel = linkDocumentModelName(relationshipName)(state);
	const formModelRaw = formModelInScene(state, activityId, documentModel);

	if (!formModelRaw) {
		return undefined;
	}

	return buildLinkFormModel(ClientModelSelectors.models()(state), formModelRaw);
}

function resolveInheritedSourceRole(state: object, activityId: string, entry: Changelog.LinkAdded): string | undefined {
	const activityDescriptor = ActivitySelectors.activityPropById(activityId, (a) => a.descriptor)(state);

	if (!ParentLinkDescriptor.isAssignableFrom(activityDescriptor)) {
		return undefined;
	}

	return entry.linkRef.linkDescriptor.entities.find((e) => e.role !== activityDescriptor.parentRelationshipRole)?.role;
}
