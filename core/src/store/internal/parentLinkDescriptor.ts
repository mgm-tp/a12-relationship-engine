// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * Structural subtype of `Activity.Descriptor` that a "master" engine
 * can populate to declare an implicit parent → child
 * link the RE child activity should treat as inherited.
 *
 * When all three required fields are present and the `parentRelationshipName`
 * matches a binding on the child, RE synthesizes an inherited `linkAdded`
 * changelog entry during init. The link is visible in the child's form
 * immediately and cannot be removed by the user.
 *
 * For sibling insertion, include `predecessor` to pass the
 * predecessor link reference through to the Data Services ADD_LINK
 * request for correct tree ordering.
 *
 * @experimental
 */
export interface ParentLinkDescriptor {
	/** Parent document reference, e.g. "ParentDocModel/1". */
	readonly parentInstance: string;
	/** Relationship model name linking parent to child. */
	readonly parentRelationshipName: string;
	/** Role of the parent entity in the relationship model. */
	readonly parentRelationshipRole: string;
	/** Optional predecessor link reference for sibling ordering. */
	readonly predecessor?: string;
}

/**
 * @experimental
 */
export namespace ParentLinkDescriptor {
	/**
	 * Returns `true` if `descriptor` has all three `ParentLinkDescriptor` fields
	 * as non-empty strings.
	 *
	 * @experimental
	 */
	export function isAssignableFrom(descriptor: unknown): descriptor is ParentLinkDescriptor {
		return (
			typeof descriptor === "object" &&
			descriptor !== null &&
			typeof (descriptor as Record<string, unknown>).parentInstance === "string" &&
			(descriptor as Record<string, unknown>).parentInstance !== "" &&
			typeof (descriptor as Record<string, unknown>).parentRelationshipName === "string" &&
			(descriptor as Record<string, unknown>).parentRelationshipName !== "" &&
			typeof (descriptor as Record<string, unknown>).parentRelationshipRole === "string" &&
			(descriptor as Record<string, unknown>).parentRelationshipRole !== ""
		);
	}
}
