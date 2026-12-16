// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

/**
 * Parameters for resolving a link between two known entity participants.
 * @experimental
 */
export interface FindLinkParams {
	readonly relationshipName: string;
	readonly source: { role: string; docRef: string };
	readonly target: { role: string; docRef: string };
}

/**
 * Resolved link tuple: `[linkRef, linkDocument]`; both `undefined` when no link exists.
 * @experimental
 */
export type FindLinkResult = readonly [linkRef: Relationship.LinkRef | undefined, linkDocument: object | undefined];
