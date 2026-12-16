// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Store, UnknownAction } from "redux";

import { ModelSelectors } from "@com.mgmtp.a12.client/client-core";

import { waitForWithStore } from "./waitFor.js";

interface Options {
	readonly activityId: string;
	readonly name: string;
	readonly type?: "overview" | "form" | "document";
}
export type WaitForModelFunc = (options: Options) => Promise<boolean | undefined>;

export function waitForModelWithStore(store: Store<object, UnknownAction>): WaitForModelFunc {
	const waitFor = waitForWithStore(store);

	return function waitForModel({ name }) {
		return waitFor((state) => {
			const modelError = ModelSelectors.modelErrorByName(name)(state);

			if (modelError !== undefined) {
				Promise.reject(modelError);
			}

			return ModelSelectors.modelByName(name)(state) !== undefined;
		});
	};
}
