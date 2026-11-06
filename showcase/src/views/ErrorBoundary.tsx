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

import * as React from "react";

interface ErrorBoundaryProps {
	children: React.ReactNode;
}

interface ErrorBoundaryState {
	error: Error | undefined;
}

/**
 * Catches unexpected rendering exceptions in its subtree and shows a fallback panel
 * instead of letting the whole React tree unmount to a blank white screen.
 *
 * React error boundaries must be class components — there is no hook-based equivalent.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
	public state: ErrorBoundaryState = { error: undefined };

	public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
		return { error };
	}

	public componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
		// eslint-disable-next-line no-console -- surface the original error for local debugging
		console.error("ErrorBoundary caught a rendering error", error, errorInfo);
	}

	private handleReset = (): void => {
		this.setState({ error: undefined });
	};

	public render(): React.ReactNode {
		const { error } = this.state;

		if (error) {
			return (
				<div style={{ padding: "16px" }}>
					<h2>Something went wrong rendering this view</h2>
					<p>{error.message}</p>
					<button type="button" onClick={this.handleReset}>
						Try again
					</button>
				</div>
			);
		}

		return this.props.children;
	}
}
