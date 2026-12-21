// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, test, expect, beforeAll, vi } from "vitest";
import { expectSaga } from "redux-saga-test-plan";
import { type IMock, Mock } from "typemoq";

import { type Activity, ActivityActions, type ApplicationSaga } from "@com.mgmtp.a12.client/client-core";

import { CddSelectors } from "../../../../../internal/cdm/cdd/redux/index.js";
import { initializeDataHoldersSaga } from "../../../../../internal/relationship/sagas/initializeDataHolders.js";

describe("com.mgmtp.a12.relationshipengine-core.lib.extensions.relationship.sagas", () => {
	describe("loadLinks", () => {
		let configMock: IMock<ApplicationSaga.Configuration>;
		let pushPayloadMock: IMock<ActivityActions.PushPayload>;
		let cancelPayloadMock: IMock<ActivityActions.CancelPayload>;
		let activityMock: IMock<Activity>;

		beforeAll(() => {
			configMock = Mock.ofType<ApplicationSaga.Configuration>();
			activityMock = Mock.ofType<Activity>();
			activityMock.setup((x) => x.id).returns(() => "a");
			pushPayloadMock = Mock.ofType<ActivityActions.PushPayload>();
			pushPayloadMock.setup((x) => x.activity).returns(() => activityMock.object);
			cancelPayloadMock = Mock.ofType<ActivityActions.CancelPayload>();
			cancelPayloadMock.setup((x) => x.replacementActivity).returns(() => activityMock.object);

			vi.spyOn(CddSelectors, "isCddActivity").mockReturnValue(false);
		});

		describe("initializeDataHolders", () => {
			test("forks its runner saga when receiving ActivityActions.push", async () => {
				const { effects } = await expectSaga(initializeDataHoldersSaga, configMock.object)
					.dispatch(ActivityActions.push(pushPayloadMock.object))
					.silentRun();

				expect(effects.fork.length).to.be.greaterThan(0);
			});

			test("forks its runner saga when receiving ActivityActions.cancel", async () => {
				const { effects } = await expectSaga(initializeDataHoldersSaga, configMock.object)
					.dispatch(ActivityActions.cancel(cancelPayloadMock.object))
					.silentRun();

				expect(effects.fork.length).to.be.greaterThan(0);
			});
		});
	});
});
