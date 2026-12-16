// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
