// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type * as TypeMoq from "typemoq";

/**
 * Turns a mock into a "thenable" to ensure promises get resolved correctly
 * (see https://github.com/florinn/typemoq/issues/66)
 */
export function thenable<T>(mock: TypeMoq.IMock<T>): void {
	// eslint-disable-next-line @typescript-eslint/no-invalid-void-type
	mock.setup((x) => (x as T & { then: void }).then).returns(() => undefined);
}

export interface RemotePromise<T = undefined> {
	readonly promise: Promise<T>;
	resolve(value: T | PromiseLike<T>): void;
	reject(reason?: unknown): void;
}

export function createRemotePromise<T>(): RemotePromise<T> {
	let resolve: (value: T | PromiseLike<T>) => void = () => {};

	let reject: (result?: T) => void = () => {};

	const promise = new Promise<T>((resolveClb, rejectClb) => {
		resolve = resolveClb;
		reject = rejectClb;
	});

	// Prevent unwanted console logs of unhandled promise rejections.
	promise.catch(() => {});

	return { promise, resolve: resolve, reject: reject };
}
