// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { actionCreatorFactory } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

const factory = actionCreatorFactory("OpenReadonlyOverview");

/**
 * Request the selection of a row for viewing readonly in a sub-activity. If a sub-activity already exists,
 * request the cancellation of it.
 */
export const selectRowReadonly = factory<SelectRowReadonlyPayload>("SELECT_ROW");

export interface SelectRowReadonlyPayload {
	/**
	 * Target activity id
	 */
	readonly activityId: string;

	/** The instanceId of the selected row/document */
	readonly instanceId: string;
}
