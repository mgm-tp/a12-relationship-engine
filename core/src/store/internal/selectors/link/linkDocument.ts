// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";

import { createSelector } from "../selector.js";

import { link } from "./link.js";

/**
 * Resolves the link document for the link identified by `linkId`, from the activity's current
 * document and link state.
 *
 * @remarks See `DocumentSelectors.linkDocument` to resolve a link document by `docRef` instead.
 * @experimental
 */
export function linkDocument(activityId: string, linkId: string): Selector<object | undefined> {
	return (state) => linkDocumentReselect(state, activityId, linkId);
}

const linkDocumentReselect = createSelector(
	[(state: object, activityId: string, linkId: string) => link(activityId, linkId)(state)],
	([, linkDocument]): object | undefined => linkDocument
);
