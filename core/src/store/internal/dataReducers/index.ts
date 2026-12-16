// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { ActivityReducers } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineActions } from "../actions.js";

import { handleAddChangelog, handleAddChangelogs } from "./addChangeLog.js";
import { handlePushChangelogCheckpoint, handleResolveChangelogCheckpoint } from "./changelogCheckpoint.js";
import { handleClearActiveDetachedRepeatRow } from "./clearActiveDetachedRepeatRow.js";
import { handleSetDropdownLoading, handleSetDropdownSearchState } from "./dropdownSelection.js";
import { handleInitDataHolders } from "./initDataHolders.js";
import { handleLoadSubDocumentGraphsDone, handleLoadSubDocumentGraphsFailed } from "./loadSubDocumentGraphs.js";
import { handleMergeChangelog } from "./mergeChangelog.js";
import { handleSeedChangelog } from "./seedChangelog.js";
import { handleSetDataHolders } from "./setDataHolders.js";
import { handleSetDialogState } from "./setDialogState.js";
import { handleSetPreProcessed } from "./setPreProcessed.js";
import { handleSetDataHolderSourceEntities } from "./setSourceEntity.js";
import { handleSetThumbnails } from "./setThumbnails.js";
import { handleTrackActiveDetachedRepeatRow } from "./trackActiveDetachedRepeatRow.js";

/** @internal */
export const RelationshipEngineDataReducers: ActivityReducers.DataReducer[] = [
	{
		reduce(dataHolders, action, defaultDataHolder) {
			return RelationshipEngineActions.Commands.initDataHolders.match(action)
				? handleInitDataHolders(dataHolders, action, defaultDataHolder)
				: dataHolders;
		}
	},
	{
		reduce(dataHolders, action, defaultDataHolder) {
			if (!defaultDataHolder) {
				return dataHolders;
			}

			if (RelationshipEngineActions.Commands.addChangeLog.match(action)) {
				return handleAddChangelog(dataHolders, action, defaultDataHolder);
			}

			if (RelationshipEngineActions.Commands.addChangeLogs.match(action)) {
				return handleAddChangelogs(dataHolders, action, defaultDataHolder);
			}

			return dataHolders;
		}
	},
	{
		reduce(dataHolders, action) {
			return RelationshipEngineActions.Commands.setDataHolders.match(action)
				? handleSetDataHolders(dataHolders, action)
				: dataHolders;
		}
	},
	{
		reduce(dataHolders, action) {
			return RelationshipEngineActions.Commands.setThumbnails.match(action)
				? handleSetThumbnails(dataHolders, action)
				: dataHolders;
		}
	},
	{
		reduce(dataHolders, action) {
			return RelationshipEngineActions.Commands.setSourceEntities.match(action)
				? handleSetDataHolderSourceEntities(dataHolders, action)
				: dataHolders;
		}
	},
	{
		reduce(dataHolders, action) {
			return RelationshipEngineActions.Commands.seedChangelog.match(action)
				? handleSeedChangelog(dataHolders, action)
				: dataHolders;
		}
	},
	{
		reduce(dataHolders, action, defaultDataHolder) {
			return RelationshipEngineActions.Commands.mergeChangelog.match(action)
				? handleMergeChangelog(dataHolders, action, defaultDataHolder)
				: dataHolders;
		}
	},
	{
		reduce(dataHolders, action, defaultDataHolder) {
			if (RelationshipEngineActions.Commands.pushChangelogCheckpoint.match(action)) {
				return handlePushChangelogCheckpoint(dataHolders, action);
			}

			if (RelationshipEngineActions.Commands.resolveChangelogCheckpoint.match(action)) {
				return handleResolveChangelogCheckpoint(dataHolders, action, defaultDataHolder);
			}

			return dataHolders;
		}
	},
	{
		reduce(dataHolders, action, defaultDataHolder) {
			return RelationshipEngineActions.Commands.setDialogState.match(action)
				? handleSetDialogState(dataHolders, action, defaultDataHolder)
				: dataHolders;
		}
	},
	{
		reduce(dataHolders, action) {
			return RelationshipEngineActions.Commands.setDropdownLoading.match(action)
				? handleSetDropdownLoading(dataHolders, action)
				: dataHolders;
		}
	},
	{
		reduce(dataHolders, action) {
			return RelationshipEngineActions.Commands.setDropdownSearchState.match(action)
				? handleSetDropdownSearchState(dataHolders, action)
				: dataHolders;
		}
	},
	{
		reduce(dataHolders, action) {
			return RelationshipEngineActions.Commands.trackActiveDetachedRepeatRow.match(action)
				? handleTrackActiveDetachedRepeatRow(dataHolders, action)
				: dataHolders;
		}
	},
	{
		reduce(dataHolders, action) {
			return RelationshipEngineActions.Commands.clearActiveDetachedRepeatRow.match(action)
				? handleClearActiveDetachedRepeatRow(dataHolders, action)
				: dataHolders;
		}
	},
	{
		reduce(dataHolders, action) {
			return RelationshipEngineActions.Commands.setPreProcessed.match(action)
				? handleSetPreProcessed(dataHolders, action)
				: dataHolders;
		}
	},
	{
		reduce(dataHolders, action) {
			if (RelationshipEngineActions.Commands.loadSubDocumentGraphs.done.match(action)) {
				return handleLoadSubDocumentGraphsDone(dataHolders, action);
			}

			if (RelationshipEngineActions.Commands.loadSubDocumentGraphs.failed.match(action)) {
				return handleLoadSubDocumentGraphsFailed(dataHolders, action);
			}

			return dataHolders;
		}
	}
];
