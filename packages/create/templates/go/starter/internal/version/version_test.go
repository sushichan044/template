package version_test

import (
	"testing"

	"github.com/stretchr/testify/assert"

	"github.com/__OWNER__/__REPOSITORY__/internal/version"
)

func TestGet(t *testing.T) {
	t.Parallel()
	v := version.Get()

	assert.NotEmpty(t, v)
}
