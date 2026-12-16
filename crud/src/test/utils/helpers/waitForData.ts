// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Store, UnknownAction } from "redux";

import { type Activity, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { waitForWithStore } from "./waitFor.js";

interface Options {
	readonly activityId: string;
	readonly descriptor: Activity.DataHolderDescriptor;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	assertCallback(data: any): void;
}

export type WaitForDataFunc = (options: Options) => Promise<boolean | undefined>;

export function waitForDataWithStore(store: Store<object, UnknownAction>): WaitForDataFunc {
	const waitFor = waitForWithStore(store);

	return function waitForData({ activityId, descriptor, assertCallback }) {
		return waitFor((state: object) => {
			const dataHolder = ActivitySelectors.dataHolderByDescriptor(activityId, descriptor)(state);

			if (dataHolder === undefined) {
				throw new Error(noDataHolderFoundError(state, activityId, descriptor));
			}

			assertCallback(dataHolder.data);
		});
	};
}

function noDataHolderFoundError(state: object, activityId: string, descriptor: Activity.DataHolderDescriptor): string {
	const activity = ActivitySelectors.activityById(activityId)(state);
	const dataHolders = (activity && activity.dataHolders) || [];

	return (
		"Could not find a matching data holder for the given descriptor [" +
		JSON.stringify(descriptor, null, 2) +
		"].\n\n" +
		"Here is a list of all data holders for the given activity [id: " +
		activityId +
		"] : " +
		JSON.stringify(dataHolders, null, 2) +
		"."
	);
}
