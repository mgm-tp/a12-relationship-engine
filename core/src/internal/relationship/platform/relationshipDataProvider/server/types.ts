// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { type Activity } from "@com.mgmtp.a12.client/client-core";
import {
	type JsonRpc2Request,
	type JsonRpc2Response,
	type QueryJsonRpc2Request,
	type Relationship,
	type LoadThumbnailUrlsJsonRpc2
} from "@com.mgmtp.a12.dataservices/dataservices-access";
import { type DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { type RelationshipActions } from "../../../actions.js";
import { type Relationship as RelationshipClientApi } from "../../../relationship.js";

/* @internal */
interface BaseRequestConfig<R extends JsonRpc2Request = JsonRpc2Request> {
	readonly id: string;
	readonly request: R;
}

/* @internal */
export interface RequestConfig extends BaseRequestConfig<QueryJsonRpc2Request> {
	readonly additionalConfig: {
		relationshipModel: string;
		sourceEntity: Relationship.LinkEntitySpec;
		targetRole: string;
	};
	readonly type: "candidate" | "link";
}

/* @internal */
export interface InstanceDocumentModel {
	readonly model: DocumentModel;
	readonly instanceId: string;
}

/* @internal */
export interface LoadRequestResult {
	readonly candidateInstances: RelationshipClientApi.CandidateInstance[];
	readonly candidateResultDocumentModels: InstanceDocumentModel[];
	readonly candidateRequests: RequestConfig[];
	readonly linkInstances: RelationshipClientApi.LinkInstance[];
	readonly linkResultDocumentModels: InstanceDocumentModel[];
	readonly linkRequests: RequestConfig[];
}

/* @internal */
export interface LoadResponseResult extends LoadRequestResult {
	readonly activity: Activity;
	readonly responses: JsonRpc2Response[];
	readonly updatePage?: boolean;
}

/* @internal */
export interface ResultPayloads {
	readonly candidatePayloads: RelationshipActions.Commands.SetCandidatesPayload[];
	readonly linkPayloads: RelationshipActions.Commands.SetLinksPayload[];
	readonly setPagePayloads: RelationshipActions.Commands.SetPagePayload[];
	readonly additionalThumbnailResponse?: LoadThumbnailUrlsJsonRpc2.Response;
}
