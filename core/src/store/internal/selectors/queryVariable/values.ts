// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity, Selector } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";
import { QueryVariables } from "../../utils/parentDocumentVariables.js";
import { DataHolderSelectors } from "../dataHolder.js";
import { document } from "../document/document.js";
import { rootDocRef } from "../document/rootDocRef.js";
import { ModelSelectors } from "../model.js";
import { createSelector } from "../selector.js";

import { queryVariableKeysOf } from "./queryVariableKeysOf.js";

/** Reference-stable empty result, so "not loaded yet" never re-renders a consumer. */
const NO_VALUES: Readonly<QueryVariables.Values> = Object.freeze({});
const NO_KEYS: readonly string[] = Object.freeze([]);

/**
 * Selects what the query-variable placeholders of one data holder resolve to right now, filtered to
 * the holder's own referenced keys — see the Query Variables chapter for the full resolution rules.
 *
 * @experimental
 */
export function values(
	activityId: string,
	descriptor: Activity.DataHolderDescriptor | undefined
): Selector<Readonly<Record<string, string | number>>> {
	return (state) => (descriptor ? valuesReselect(state, activityId, descriptor) : NO_VALUES);
}

const valuesReselect = createSelector(
	[
		(state: object, activityId: string, descriptor: Activity.DataHolderDescriptor) =>
			sourceDocumentModelName(activityId, descriptor)(state),
		(state: object, activityId: string, descriptor: Activity.DataHolderDescriptor) =>
			ModelSelectors.sourceDocumentModel(activityId, descriptor)(state),
		(state: object, activityId: string, descriptor: Activity.DataHolderDescriptor) =>
			sourceDocRef(activityId, descriptor)(state),
		(state: object, activityId: string, descriptor: Activity.DataHolderDescriptor) => {
			const docRef = sourceDocRef(activityId, descriptor)(state);

			return docRef ? document(activityId, docRef)(state) : undefined;
		},
		(state: object, activityId: string, descriptor: Activity.DataHolderDescriptor) => {
			const dataHolder = DataHolderSelectors.byDescriptor(activityId, descriptor)(state);

			return dataHolder ? queryVariableKeysOf(dataHolder)(state) : NO_KEYS;
		}
	],
	(sourceDMName, sourceDocumentModel, docRef, sourceDocument, referencedKeys): Readonly<QueryVariables.Values> => {
		if (!sourceDMName || !sourceDocumentModel || !sourceDocument) {
			return NO_VALUES;
		}

		const substituted = QueryVariables.forDocument(sourceDMName, docRef, sourceDocument, sourceDocumentModel);
		const resolved: QueryVariables.Values = {};

		// Only the placeholders the queries carry: a document field no query names can change
		// without making the list stale.
		for (const key of referencedKeys) {
			if (key in substituted) {
				resolved[key] = substituted[key];
			}
		}

		return resolved;
	}
);

function sourceDocRef(activityId: string, descriptor: Activity.DataHolderDescriptor): Selector<string | undefined> {
	return (state) => {
		const slices = DataHolderSelectors.byDescriptor(activityId, descriptor)(state)?.slices;
		const holderDocRef = RelationshipEngineDataHolder.Slices.isInstance(slices)
			? slices.sourceEntity.docRef
			: undefined;

		return holderDocRef ?? rootDocRef(activityId)(state);
	};
}

/** Substitution sites resolve the ModelMap key, not the model's own `header.id`. */
function sourceDocumentModelName(
	activityId: string,
	descriptor: Activity.DataHolderDescriptor
): Selector<string | undefined> {
	return (state) => {
		const slices = DataHolderSelectors.byDescriptor(activityId, descriptor)(state)?.slices;

		if (!RelationshipEngineDataHolder.Slices.isInstance(slices)) {
			return undefined;
		}

		return ModelSelectors.sourceDocumentModelName(
			slices.uiConfiguration.relationshipName,
			slices.sourceEntity.role
		)(state);
	};
}
