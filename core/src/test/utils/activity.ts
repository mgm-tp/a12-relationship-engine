// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Activity, type ActivityMap } from "@com.mgmtp.a12.client/client-core";
import type { OverviewEngineApi } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

export interface TestActivityProps extends Partial<Activity> {
	readonly id: string;
	readonly activityDataHolder?: Partial<Activity.DataHolder>;
	readonly dirtyStateOfActivityDataHolder?: boolean;
}

export function createActivity(props: TestActivityProps): Activity {
	const {
		id,
		initiatingActivityId,
		descriptor,
		cancelConfirmationRequired,
		dataHolders,
		activationTimestamp,
		lock,
		activityDataHolder,
		dirtyStateOfActivityDataHolder
	} = props;

	const activityDescriptor = descriptor !== undefined ? descriptor : { model: "CRUD" };

	const activity: Activity = {
		id,
		descriptor: activityDescriptor,
		activationTimestamp: activationTimestamp || 0,
		dataHolders:
			dataHolders === undefined || dataHolders.length === 0
				? [
						createDataHolder({
							descriptor: activityDescriptor,
							dirty: dirtyStateOfActivityDataHolder,
							...activityDataHolder
						})
					]
				: dataHolders,
		initiatingActivityId,
		cancelConfirmationRequired,
		lock
	};

	return activity;
}

export function createDataHolder<T = {}>(options: Partial<Activity.DataHolder<T>> = {}): Activity.DataHolder<T> {
	const { descriptor, data, datasourceActivityId, loadingState, savingState, dirty, busy, error, slices } = options;

	return {
		descriptor: descriptor || { model: "CRUD" },
		data: data || ({} as T),
		datasourceActivityId,
		loadingState: loadingState || "loaded",
		savingState: savingState || "not_saved",
		dirty: dirty || false,
		busy: busy || false,
		error,
		slices: slices || {}
	};
}

export function setupActivityMap(activities: Activity[]): ActivityMap {
	return activities.reduce((activityMap, activity) => ({ ...activityMap, [activity.id]: activity }), {});
}

export interface DocumentListData {
	/**
	 * List of documents to be displayed in an overview engine. Each
	 * document requires a unique model id.
	 *
	 * When using infinite scrolling the list can be discontinuous.
	 */
	readonly documents: (Activity.Data.Document | undefined)[];

	/**
	 * Total number of documents that are currently loaded in the activity's data.
	 *
	 * When using infinite scrolling, the count can be undefined initially.
	 */
	readonly totalDocumentsCount: number | undefined;

	/**
	 * The results of statistical operations for each column
	 */
	readonly summaryResult?: OverviewEngineApi.SummaryResult;
}

export namespace DocumentListData {
	export function isInstance(data: object | undefined): data is DocumentListData {
		const { documents, totalDocumentsCount }: Partial<DocumentListData> = data || {};

		return (
			Array.isArray(documents) &&
			documents.every((d) => Activity.Data.Document.isInstance(d) || d === undefined) &&
			(typeof totalDocumentsCount === "number" || totalDocumentsCount === undefined)
		);
	}
}
