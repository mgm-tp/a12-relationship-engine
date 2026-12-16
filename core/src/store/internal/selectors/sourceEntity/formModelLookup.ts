// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type FormModel, isFormModelDetachedRepeat } from "@com.mgmtp.a12.formengine/formengine-core";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";
import type { FormModelIndex } from "../../utils/formModelLookup.js";
import { parseInstanceId } from "../../utils/instanceId.js";

import type { SourceEntityHolder } from "./types.js";

/**
 * @internal
 * Extracts the form model element ID from a data holder's instanceId.
 */
export function getUiModelId(holder: SourceEntityHolder): string | undefined {
	if (
		RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance(holder) ||
		RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance(holder)
	) {
		return parseInstanceId(holder.slices.id)?.uiModelName;
	}

	if (RelationshipEngineDataHolder.DropdownSelectionDataHolder.isInstance(holder)) {
		return parseInstanceId(holder.descriptor.instanceId)?.uiModelName;
	}

	return undefined;
}

/**
 * @internal
 * Walks the full nested-repeat ancestor chain for a holder's UI model, nearest-first: if the UI
 * model's own element is a DetachedRepeat it is the first entry, followed by each enclosing
 * DetachedRepeat found via `ancestorDetachedRepeatById`. Cycle-guarded defensively; a well-formed
 * index never produces one.
 */
export function findAncestorDetachedRepeatChain(
	uiModelId: string | undefined,
	fmIndex: FormModelIndex
): ReadonlyArray<FormModel.DetachedRepeat> {
	if (!uiModelId) {
		return [];
	}

	const elementId = fmIndex.elementIdByUiModelId[uiModelId];

	if (!elementId) {
		return [];
	}

	const element = fmIndex.byId[elementId];
	const chain: FormModel.DetachedRepeat[] = [];
	const visited = new Set<string>();
	const maxChainLength = Object.keys(fmIndex.byId).length;

	let current = element && isFormModelDetachedRepeat(element) ? element : fmIndex.ancestorDetachedRepeatById[elementId];

	while (current && !visited.has(current.id) && chain.length < maxChainLength) {
		chain.push(current);
		visited.add(current.id);
		current = fmIndex.ancestorDetachedRepeatById[current.id];
	}

	return chain;
}
