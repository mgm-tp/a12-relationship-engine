// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { put, call, select, type SagaGenerator } from "typed-redux-saga";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import type { DataProvider } from "@com.mgmtp.a12.client/client-core";

import { ChangelogSelectors } from "../../../../store/index.js";
import {
	type RequestSelectorMapNG as RERequestSelectorMap,
	DefaultRequestSelectorMapNG as REDefaultRequestSelectorMap
} from "../../requestSelectorMap.js";
import type { SaveProviderHandler } from "../types.js";

import { collectMissingLinkDocuments } from "./collectMissingLinkDocuments.js";
import { finalizeSave } from "./finalizeSave.js";
import { handleMergeSave } from "./handleMergeSave.js";
import { handlePersistSave } from "./handlePersistSave.js";
import { promptLinkDocumentForm } from "./promptLinkDocumentForm.js";
import type { SaveState } from "./types.js";

/**
 * Handler for save operations in the Relationship Engine.
 *
 * Handles three save scenarios:
 * - **noop**: No changes – signals save complete immediately.
 * - **merge**: Child changelog is merged into the parent's changelog.
 * - **persist**: Changes are persisted to the server via RPC requests.
 *
 * After persisting, the handler dispatches `ActivityActions.reloadData`
 * to trigger a fresh load cycle for the affected activities.
 */
export class SaveHandler implements SaveProviderHandler {
	readonly name = "SaveHandler";
	private readonly requestSelectorMap: RERequestSelectorMap;

	constructor(requestSelectorMap?: RERequestSelectorMap) {
		this.requestSelectorMap = requestSelectorMap ?? REDefaultRequestSelectorMap;
	}

	*handle(params: DataProvider.SaveConfig): SagaGenerator<void> {
		let saveState = yield* call(resolveSaveState, params.activityId);

		// Only a persist save builds ADD_LINK, so prompting on a merge or noop save would collect a
		// document no request carries.
		if (saveState.kind === "persist") {
			const missing = yield* call(collectMissingLinkDocuments, params.activityId);

			if (missing.length > 0) {
				const outcome = yield* call(promptLinkDocumentForm, params.activityId, missing);

				if (outcome !== "confirmed") {
					// `saveActivityFailed` replaces a non-`Activity.Error` payload with its own generic error,
					// which would clobber the resolution message.
					yield* put(params.details.saving.failed(outcome === "cancelled" ? {} : outcome));

					return;
				}

				// The prompt patched the changelog, so the routing state must be recomputed —
				// otherwise the persisted change set would not contain the collected link document.
				saveState = yield* call(resolveSaveState, params.activityId);
			}
		}

		if (saveState.kind === "noop") {
			yield* call(finalizeSave, params, saveState.activityId);

			return;
		}

		if (saveState.kind === "merge") {
			yield* call(handleMergeSave, params, saveState);

			return;
		}

		yield* call(handlePersistSave, params, saveState, this.requestSelectorMap);
	}
}

/**
 * Creates a new SaveHandler instance.
 */
export function createSaveHandler(requestSelectorMap?: RERequestSelectorMap): SaveHandler {
	return new SaveHandler(requestSelectorMap);
}

function* resolveSaveState(activityId: string): SagaGenerator<SaveState> {
	const activity = yield* select(ActivitySelectors.activityById(activityId));
	const parentActivityId = activity?.initiatingActivityId;

	if (parentActivityId) {
		const parentChangelog = yield* select(ChangelogSelectors.changelog(parentActivityId));

		if (parentChangelog) {
			const changes = yield* select(ChangelogSelectors.mergeableChanges(activityId));

			return { kind: "merge", activityId, parentActivityId, changes: changes ?? [] };
		}
	}

	const changelog = yield* select(ChangelogSelectors.changelog(activityId));
	const effectiveChanges = yield* select(ChangelogSelectors.effectiveChanges(activityId));

	if (!changelog || effectiveChanges.length === 0) {
		return { kind: "noop", activityId };
	}

	return { kind: "persist", activityId, effectiveChanges, changelog, parentActivityId };
}
