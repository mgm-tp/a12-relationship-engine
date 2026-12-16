// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { UnknownAction } from "redux";
import { expectSaga } from "redux-saga-test-plan";
import * as matchers from "redux-saga-test-plan/matchers.js";
import { dynamic } from "redux-saga-test-plan/providers.js";

import { type Activity, ActivityReducers, type DataProvider } from "@com.mgmtp.a12.client/client-core";

import { cddReducers, cddDataHolderReducerExtension } from "../../../internal/cdm/cdd/redux/index.js";
import type { Models } from "../../../internal/cdm/dataProvider/CddDataHandler.js";
import { cddDataProvider, resolveModels } from "../../../internal/cdm/dataProvider/cddDataProvider.js";
import { dgReducerFactory } from "../../../internal/documentGraph/redux/index.js";

export type State = { activities: Record<string, Activity> };
export type ProvideConfig = Omit<DataProvider.ProvideDataConfig, "activityId">;

const provideData = cddDataProvider.provideData.bind(cddDataProvider);
const activityReducer = ActivityReducers.createActivityReducers({
	dataReducers: [...dgReducerFactory(cddDataHolderReducerExtension), ...cddReducers]
});

export class ActivityStore {
	readonly actions: string[] = [];

	constructor(
		public state: State,
		private readonly modelsOf: (activityId: string) => Models
	) {}

	dispatch(action: UnknownAction): void {
		this.state = this.reduce(this.state, action);
	}

	async provide(activityId: string, config: ProvideConfig): Promise<void> {
		const { storeState } = await expectSaga(provideData, { activityId, ...config } as DataProvider.ProvideDataConfig)
			.withReducer(this.reduce, this.state)
			.provide([[matchers.fork.fn(resolveModels), dynamic(this.modelsTaskOf)]])
			.run(false);
		this.state = storeState as State;
	}

	private readonly reduce = (state: State = { activities: {} }, action: UnknownAction): State => {
		this.actions.push(action.type);

		return { ...state, activities: activityReducer(state.activities, action) };
	};

	private readonly modelsTaskOf = ({ args }: { args: readonly [string] }) => ({
		toPromise: () => Promise.resolve(this.modelsOf(args[0]))
	});
}
