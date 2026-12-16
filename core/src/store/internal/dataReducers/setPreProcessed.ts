// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";

export function handleSetPreProcessed(
	dataHolders: Activity.DataHolder[],
	_action: Action<RelationshipEngineActions.Commands.SetPreProcessedPayload>
): Activity.DataHolder[] {
	return dataHolders.map((dh) => {
		if (!RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance(dh)) {
			return dh;
		}

		return {
			...dh,
			slices: { ...dh.slices, preProcessed: true }
		};
	});
}
