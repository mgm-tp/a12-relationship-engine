// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";
import type { Changelog } from "../../state.js";

/**
 * Selects the changelog data holder payload for the given activity.
 * @experimental
 */
export function changelog(activityId: string): Selector<Changelog | undefined> {
	return (state) => changelogReselect(state, activityId);
}

const changelogReselect = (state: object, activityId: string) =>
	ActivitySelectors.activityPropById(
		activityId,
		(a) => a.dataHolders.find(RelationshipEngineDataHolder.ChangelogDataHolder.isInstance)?.data
	)(state);
