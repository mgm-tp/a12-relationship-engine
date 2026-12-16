// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { UnknownAction } from "redux";
import { vi, assert } from "vitest";

import type { Model as ModelAPI } from "@com.mgmtp.a12.base/base-model-api";
import {
	type Activity,
	ActivityActions,
	type DataProvider,
	type ReferencedModel,
	NEW_INSTANCE_IDENTIFIER
} from "@com.mgmtp.a12.client/client-core";
import { Dispatcher, type JsonRpc2Request } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { Change } from "@com.mgmtp.a12.formengine/formengine-core";
import type { GroupInstance, EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { ScdmDataHolderShape } from "../../../internal/cdm/cdd/redux/dhReducersImpl.js";
import { CddActions } from "../../../internal/cdm/cdd/redux/index.js";
import { MOCK_MODEL_GRAPH } from "../../mocks/relationships/ModelGraph.js";
import { createGeneralStore } from "../../mocks/store/store.js";
import { createActivity } from "../../utils/activity.js";

import { ActivityStore, type State } from "./activityStore.js";
import type { FakeDataServices } from "./fakeDataServices.js";
import { type Scene, ACTIVITY_ID } from "./saveLifecycleScene.js";

type ScdmData = NonNullable<ScdmDataHolderShape["data"]>;

export class Session {
	private constructor(
		readonly server: FakeDataServices,
		readonly scene: Scene,
		private readonly store: ActivityStore
	) {}

	static async open(
		server: FakeDataServices,
		scene: Scene,
		instance: string,
		selectedLinkId?: string
	): Promise<Session> {
		vi.spyOn(Dispatcher, "rpc").mockImplementation(
			(_language, requests) => new Promise((resolve) => resolve(server.handle(requests as JsonRpc2Request[])))
		);
		const descriptor = { model: scene.rootModel, instance, selectedLinkId };
		const activity = createActivity({ id: ACTIVITY_ID, descriptor, activityDataHolder: { loadingState: "loading" } });
		const models = [...scene.modelsInScene, scene.modelsOf(ACTIVITY_ID).formModel];
		const initial = createGeneralStore({ activities: [activity], models }).getState() as State;
		const session = new Session(server, scene, new ActivityStore(initial, scene.modelsOf));
		await session.load(ACTIVITY_ID);

		return session;
	}

	get actions(): readonly string[] {
		return this.store.actions;
	}

	get rootDocRef(): string {
		return this.store.state.activities[ACTIVITY_ID].descriptor.instance ?? NEW_INSTANCE_IDENTIFIER;
	}

	get dataHolder(): Activity.DataHolder {
		return this.store.state.activities[ACTIVITY_ID].dataHolders[0];
	}

	get data(): ScdmData {
		const data = (this.dataHolder as ScdmDataHolderShape).data;
		assert.isDefined(data);

		return data;
	}

	get cdd(): GroupInstance {
		const cdd = this.data.cddState.cachedCdd?.cdd;
		assert.isDefined(cdd);

		return cdd as GroupInstance;
	}

	save(activityId: string = ACTIVITY_ID): Promise<string[]> {
		return this.persist(activityId, ActivityActions.save, true);
	}

	commit(activityId: string = ACTIVITY_ID): Promise<string[]> {
		return this.persist(activityId, ActivityActions.commit, false);
	}

	load(activityId: string = ACTIVITY_ID): Promise<void> {
		tick();

		return this.store.provide(activityId, { operation: "load", dataHolders: [], details: {} });
	}

	change(document: object, path: EntityInstancePath, activityId: string = ACTIVITY_ID): void {
		const change: Change = { type: "ValueChanged", path };
		this.dispatch(
			CddActions.changeCddDocument({
				activityId,
				document,
				changes: { change },
				modelGraph: MOCK_MODEL_GRAPH,
				...({ modelsInScene: this.scene.modelsInScene.map(toLoadedReferencedModel) } as object)
			})
		);
	}

	dispatch(action: UnknownAction): void {
		tick();
		this.store.dispatch(action);
	}

	private async persist(
		activityId: string,
		persisting: typeof ActivityActions.save | typeof ActivityActions.commit,
		updateActivityData: boolean
	): Promise<string[]> {
		const before = this.server.writes.length;
		let failure: unknown;
		const saving = {
			done: (result: ActivityActions.SaveResult) => persisting.done({ params: { activityId }, result }),
			failed: (error: object) => {
				failure = error;

				return persisting.failed({ params: { activityId }, error });
			}
		};
		const { dataHolders } = this.store.state.activities[activityId];
		const details = { saving, updateActivityData } as unknown as DataProvider.SaveDataActionPayload;
		tick();
		await this.store.provide(activityId, { operation: "save", dataHolders, details });

		if (failure !== undefined) {
			assert.fail(`save of ${activityId} reported a failure: ${JSON.stringify(failure)}`);
		}

		return this.server.writes.slice(before);
	}
}

function tick(): void {
	vi.setSystemTime(Date.now() + 1000);
}

function toLoadedReferencedModel(model: ModelAPI): ReferencedModel.Loaded {
	return { loadingState: "loaded", model };
}
