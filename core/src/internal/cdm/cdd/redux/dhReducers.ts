// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdd
 * @experimental
 */

import type { ActivityReducers } from "@com.mgmtp.a12.client/client-core";

import {
	merge,
	addCddLink,
	removedCddLink,
	replacedCddLink,
	saveSubActivity,
	changeCddDocument,
	setSubActivityData,
	initAndLoadCandidates
} from "./actions.js";
import { handleChangeCddDocument } from "./changeCdd/changeCddImpl.js";
import {
	handleMergeDg,
	handleCddAddLinks,
	handleInitCandidates,
	handleCddRemoveLinks,
	handleCddReplaceLink,
	handleSaveSubActivity,
	type ScdmDataHolderShape,
	handleSetSubActivityData
} from "./dhReducersImpl.js";

/**
 * Use these reducers for actions on the Composed Data Documents (Cdd)
 * **including (!)** DocumentGraph functionality.
 *
 * Note: **Do not** register DocumentGraph dataReducers together with these as this here is supposed to be a override.
 * This override adds CDD support, like triggering loadData with pending subCdds, Cdd document caching etc.
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export const dhReducers: ActivityReducers.DataReducer[] = [
	{
		reduce(dataHolders, action) {
			return initAndLoadCandidates.match(action) ? handleInitCandidates(dataHolders, action) : dataHolders;
		}
	},
	{
		reduce(dataHolders, action, defaultDataHolder) {
			return setSubActivityData.match(action)
				? dataHolders?.map((dh) =>
						dh === defaultDataHolder ? handleSetSubActivityData(dh as ScdmDataHolderShape, action) : dh
					)
				: dataHolders;
		}
	},
	// ===== Wrappers =====
	{
		// MERGE
		reduce(dataHolders, action, defaultDataHolder) {
			return merge.match(action)
				? dataHolders?.map((dh) => (dh === defaultDataHolder ? handleMergeDg(dh as ScdmDataHolderShape, action) : dh))
				: dataHolders;
		}
	},
	{
		// ADD_LINK
		reduce(dataHolders, action, defaultDataHolder) {
			return addCddLink.match(action)
				? dataHolders?.map((dh) =>
						dh === defaultDataHolder ? handleCddAddLinks(dh as ScdmDataHolderShape, action) : dh
					)
				: dataHolders;
		}
	},
	{
		// REMOVE_LINK
		reduce(dataHolders, action, defaultDataHolder) {
			return removedCddLink.match(action)
				? dataHolders?.map((dh) =>
						dh === defaultDataHolder ? handleCddRemoveLinks(dh as ScdmDataHolderShape, action) : dh
					)
				: dataHolders;
		}
	},
	{
		// REPLACE_LINK
		reduce(dataHolders, action, defaultDataHolder) {
			return replacedCddLink.match(action)
				? dataHolders?.map((dh) =>
						dh === defaultDataHolder ? handleCddReplaceLink(dh as ScdmDataHolderShape, action) : dh
					)
				: dataHolders;
		}
	},

	// ===== Implementations =====
	{
		// CHANGE_DOCUMENT
		reduce(dataHolders, action, defaultDataHolder) {
			return changeCddDocument.match(action)
				? dataHolders?.map((dh) =>
						dh === defaultDataHolder ? handleChangeCddDocument(dh as ScdmDataHolderShape, action) : dh
					)
				: dataHolders;
		}
	},
	{
		// SAVE_SUB_ACTIVITY
		reduce(dataHolders, action, defaultDataHolder) {
			return saveSubActivity.match(action)
				? dataHolders?.map((dh) =>
						dh === defaultDataHolder ? handleSaveSubActivity(dh as ScdmDataHolderShape, action) : dh
					)
				: dataHolders;
		}
	}
];
