// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */
import { type Action } from "typescript-fsa";

import { type Activity } from "@com.mgmtp.a12.client/client-core";

import { type RelationshipActions } from "../actions.js";
import { type Relationship } from "../relationship.js";

/** @internal */
export function handleResetMutations(
	_: Activity.DataHolder<Relationship.Mutation[]>,
	action: Action<RelationshipActions.Commands.ResetMutationsPayload>
): Activity.DataHolder<Relationship.Mutation[]> {
	return action.payload.mutationsDataHolder;
}
