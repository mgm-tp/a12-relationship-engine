/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

/**
 * @packageDocumentation
 * @module relationship
 */

import {
	JsonRpc2Response,
	RelationshipJsonRpc2request,
	type JsonRpc2Request,
	type JsonRpc2ResponseError,
	type Relationship
} from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { EngineStore } from "@com.mgmtp.a12.formengine/formengine-core";

/**
 * A relationship error as reported by the server, before the form element that displays it has
 * been resolved.
 * @internal
 */
export interface RelationshipServerError {
	readonly relationshipName: string;
	readonly errorTextKey?: string;
	readonly errorText: string;
	readonly language: string;
	readonly errorCode?: string;
	readonly severity?: EngineStore.Validation.MessageSeverity;
}

/** Data Services does not name the relationship in a link error, so the caller must supply it. @internal */
export type RelationshipByRequestId = ReadonlyMap<string, string>;

/** Link requests correlated for error attribution: by JSON-RPC id, plus the relationships whose links touch the saving activity's root document. @internal */
export interface RequestCorrelation {
	readonly byRequestId: RelationshipByRequestId;
	readonly referencingRoot: ReadonlySet<string>;
}

/** Link requests are keyed by their link id; the root reference feeds the id-less fallback. @internal */
export function correlateLinkRequests(
	requests: readonly JsonRpc2Request[],
	rootDocRef: string | undefined
): RequestCorrelation {
	const byRequestId = new Map<string, string>();
	const referencingRoot = new Set<string>();

	for (const request of requests) {
		if (RelationshipJsonRpc2request.isInstance(request) && typeof request.id === "string") {
			const descriptor = linkDescriptorOf(request);

			if (descriptor === undefined) {
				continue;
			}

			byRequestId.set(request.id, descriptor.relationshipModel);

			if (referencesRoot(descriptor, rootDocRef)) {
				referencingRoot.add(descriptor.relationshipModel);
			}
		}
	}

	return { byRequestId, referencingRoot };
}

function linkDescriptorOf(request: RelationshipJsonRpc2request): Relationship.LinkDescriptor | undefined {
	switch (request.method) {
		case "ADD_LINK":
		case "RELINK_DOCUMENT":
			return request.params.linkDescriptor;
		case "DELETE_LINK":
		case "MODIFY_LINK":
			return request.params.linkRef.linkDescriptor;
		default:
			return undefined;
	}
}

function referencesRoot(descriptor: Relationship.LinkDescriptor, rootDocRef: string | undefined): boolean {
	return rootDocRef !== undefined && descriptor.entities.some(isEntityForRoot);

	function isEntityForRoot(entity: Relationship.LinkEntitySpec): boolean {
		return entity.docRef === rootDocRef;
	}
}

const LINK_VALIDATION_ERROR_CODE = -32024;
const LINK_VALIDATION_KEY_PREFIX = "error.link_validation.";

/** @internal */
export function toRelationshipServerErrors(
	error: unknown,
	correlation: RequestCorrelation,
	language: string
): RelationshipServerError[] {
	if (correlation.byRequestId.size === 0) {
		return [];
	}

	const responses = Array.isArray(error) ? error : [error];

	return responses.flatMap((response) => toRelationshipServerError(response, correlation, language));
}

function toRelationshipServerError(
	response: unknown,
	correlation: RequestCorrelation,
	language: string
): RelationshipServerError[] {
	if (!JsonRpc2Response.error.isInstance(response)) {
		return [];
	}

	const relationshipName = relationshipFor(response, correlation);

	if (relationshipName === undefined || !JsonRpc2Response.Exception.isInstance(response.error.data)) {
		return [];
	}

	const { data } = response.error;

	return [
		{
			relationshipName,
			errorText: data.description.default,
			errorTextKey: data.description.key,
			errorCode: String(response.error.code),
			severity: toSeverity(data.level),
			language
		}
	];
}

function relationshipFor(response: JsonRpc2ResponseError, correlation: RequestCorrelation): string | undefined {
	if (typeof response.id === "string") {
		const exact = correlation.byRequestId.get(response.id);

		if (exact !== undefined) {
			return exact;
		}
	}

	if (!isLinkValidationError(response.error)) {
		return undefined;
	}

	const relationships = new Set(correlation.byRequestId.values());

	if (relationships.size === 1) {
		const [relationshipName] = relationships;

		return relationshipName;
	}

	// Nested document link errors omit a request id; the link touching the root document names it.
	if (correlation.referencingRoot.size === 1) {
		const [relationshipName] = correlation.referencingRoot;

		return relationshipName;
	}

	return undefined;
}

function isLinkValidationError(error: JsonRpc2Response.JsonRpc2Error): boolean {
	return (
		error.code === LINK_VALIDATION_ERROR_CODE &&
		JsonRpc2Response.Exception.isInstance(error.data) &&
		error.data.description.key.startsWith(LINK_VALIDATION_KEY_PREFIX)
	);
}

function toSeverity(level: string): EngineStore.Validation.MessageSeverity {
	switch (level) {
		case "WARNING":
		case "INFO":
			return level;
		case "DEBUG":
			return "INFO";
		default:
			// unknown level: fail toward visibility rather than silently dropping the message
			return "ERROR";
	}
}
